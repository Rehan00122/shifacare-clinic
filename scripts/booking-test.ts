// End-to-end checks for lib/booking.ts against a real database.
// ⚠ Resets the database to seed data (start and end). Run: DATABASE_URL=... npm run test:booking
import assert from "node:assert/strict"
import {
  allAppointments, cancelProposal, confirmProposal, createProposal, myAppointments, pendingProposalId, validateSlot,
} from "@/lib/booking"
import { sql } from "@/lib/db"
import { seed } from "@/lib/seed"
import { loadHours, saveHours } from "@/lib/schedule"
import { doctorById } from "@/lib/clinic"

const idOf = async (email: string) => (await sql<{ id: number }[]>`select id from users where email = ${email}`)[0].id
const starts = (xs: { start: string }[]) => xs.map((x) => x.start)

async function main() {
  await seed()
  const [bilal, usama, rabia, hira] = await Promise.all(
    ["bilal", "usama", "rabia", "hira"].map((n) => idOf(`${n}@shifacare.example`)),
  )

  // T1: reschedule with confirmation — nothing changes before Confirm
  const [bAppt] = await myAppointments(bilal)
  assert.equal(bAppt.start, "2026-12-17T11:00")
  assert.deepEqual(await validateSlot(1, "2026-12-18", "11:00"), { ok: true })
  const p1 = await createProposal({ patientId: bilal, action: "reschedule", appointmentId: bAppt.id, oldStart: bAppt.start, newStart: "2026-12-18T11:00" })
  assert.equal((await myAppointments(bilal))[0].start, "2026-12-17T11:00", "unchanged before confirm")
  assert.equal(await pendingProposalId(bilal), p1)
  const r1 = await confirmProposal(bilal, p1)
  assert.ok(r1.ok, JSON.stringify(r1))
  assert.match(r1.message, /from Thursday 17 December 2026 at 11:00 to Friday 18 December 2026 at 11:00/)
  assert.equal((await myAppointments(bilal))[0].start, "2026-12-18T11:00")
  assert.equal((await confirmProposal(bilal, p1)).ok, false, "second confirm does nothing")

  // T2: reception sees new time + history; old slot free
  const nadia = await allAppointments({ doctorId: 1 })
  const moved = nadia.find((a) => a.id === bAppt.id)!
  assert.equal(moved.start, "2026-12-18T11:00")
  assert.deepEqual(moved.history, [{ action: "RESCHEDULED", oldStart: "2026-12-17T11:00", newStart: "2026-12-18T11:00", by: "patient" }])
  assert.deepEqual(await validateSlot(1, "2026-12-17", "11:00"), { ok: true }, "old slot is free")
  assert.equal((await allAppointments({ date: "2026-12-18" })).length, 1, "date filter")

  // T3: double booking blocked, alternatives offered; "no" books nothing; picking one books it
  const taken = await validateSlot(1, "2026-12-18", "11:00")
  assert.ok(!taken.ok && taken.code === "taken")
  assert.deepEqual(starts(taken.alternatives), ["2026-12-18T10:30", "2026-12-18T11:30", "2026-12-21T10:30", "2026-12-21T11:00"])
  const p2 = await createProposal({ patientId: hira, action: "book", doctorId: 1, newStart: "2026-12-18T11:30" })
  assert.ok(await cancelProposal(hira, p2))
  assert.equal((await myAppointments(hira)).length, 0, "no → nothing booked")
  const p3 = await createProposal({ patientId: hira, action: "book", doctorId: 1, newStart: "2026-12-18T11:30" })
  assert.ok((await confirmProposal(hira, p3)).ok)
  assert.equal((await myAppointments(hira))[0].start, "2026-12-18T11:30")

  // Race: two patients confirm the same free slot at the same moment → exactly one wins
  const pa = await createProposal({ patientId: rabia, action: "book", doctorId: 2, newStart: "2026-12-18T16:30" })
  const pb = await createProposal({ patientId: usama, action: "book", doctorId: 2, newStart: "2026-12-18T16:30" })
  const race = await Promise.all([confirmProposal(rabia, pa), confirmProposal(usama, pb)])
  assert.equal(race.filter((r) => r.ok).length, 1, `exactly one wins: ${JSON.stringify(race)}`)
  const loser = race.find((r) => !r.ok)!
  console.log("race loser:", !loser.ok && loser.reason)
  assert.ok(!loser.ok && /taken|already booked/.test(loser.reason) && loser.alternatives.length > 0)

  // Stale proposal: appointment moved after the proposal was made → nothing changes
  const [uAppt] = await myAppointments(usama)
  const p4 = await createProposal({ patientId: usama, action: "reschedule", appointmentId: uAppt.id, oldStart: uAppt.start, newStart: "2026-12-16T17:00" })
  await sql`update appointments set start = '2026-12-16 17:30' where id = ${uAppt.id}`
  const r4 = await confirmProposal(usama, p4)
  assert.ok(!r4.ok && /changed since/.test(r4.reason))
  assert.equal((await myAppointments(usama)).find((a) => a.id === uAppt.id)!.start, "2026-12-16T17:30")

  // Cancel flow frees the slot
  const [rAppt] = await myAppointments(rabia)
  const p5 = await createProposal({ patientId: rabia, action: "cancel", appointmentId: rAppt.id, oldStart: rAppt.start })
  assert.ok((await confirmProposal(rabia, p5)).ok)
  assert.equal((await myAppointments(rabia)).find((a) => a.id === rAppt.id)!.status, "CANCELLED")
  assert.deepEqual(await validateSlot(3, "2026-12-17", "11:00"), { ok: true })

  // Ownership: another patient can't confirm or cancel someone else's proposal
  const p6 = await createProposal({ patientId: hira, action: "book", doctorId: 3, newStart: "2026-12-22T11:00" })
  await assert.rejects(confirmProposal(bilal, p6), /not found/)
  assert.equal(await cancelProposal(bilal, p6), false)

  // Edge rules with alternatives
  const sat = await validateSlot(1, "2026-12-19", "11:00")
  assert.ok(!sat.ok && sat.code === "closed" && sat.alternatives[0].start.startsWith("2026-12-21"))
  const tue = await validateSlot(2, "2026-12-15", "16:00")
  assert.ok(!tue.ok && tue.code === "not_working" && tue.alternatives[0].start.startsWith("2026-12-16"))

  // Doctor hours: Dr. Kashif adds Tuesday 16:00–19:00 → Tuesday 18:30 bookable, Wed 15:00 now outside; Reset restores
  assert.equal((await validateSlot(2, "2026-12-22", "16:00")).ok, false, "Kashif closed on Tuesday by default")
  const outside = await saveHours({ id: 2, workDays: [1, 2, 3, 5], start: "16:00", end: "19:00" })
  assert.equal((await validateSlot(2, "2026-12-22", "18:30")).ok, true, "new Tuesday evening hours are bookable")
  assert.equal((await validateSlot(2, "2026-12-23", "15:00")).ok, false, "15:00 is before his new start")
  assert.ok(outside >= 0)
  doctorById(2)!.start = "15:00" // simulate a fresh server instance with stale memory…
  await loadHours() // …which reloads the saved hours from the DB
  assert.equal(doctorById(2)!.start, "16:00")
  await seed()
  assert.deepEqual([doctorById(2)!.workDays, doctorById(2)!.start, doctorById(2)!.end], [[1, 3, 5], "15:00", "18:00"], "reset restores hours")
  await loadHours()
  assert.equal(doctorById(2)!.end, "18:00", "reset restored them in the DB too")
  console.log("booking test: all passed")
}

main()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => sql.end())
