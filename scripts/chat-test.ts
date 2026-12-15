// Edge-case checks for lib/chat.ts (no AI calls — intents are given directly).
// ⚠ Resets the database to seed data. Run against a throwaway DB: DATABASE_URL=... npm run test:chat
import assert from "node:assert/strict"
import { allAppointments, myAppointments } from "@/lib/booking"
import {
  cancelAndReply, chatHistory, confirmAndReply, currentConversationId, isEmergency, isNo, isYes, listConversations, looksLikePhone,
  normalizePhone, openChat, PHONE_ASK, pickOfferedSlot, recentForAI, replyWithSchedule, savePhoneAndReply, startNewChat,
} from "@/lib/chat"
import { sql } from "@/lib/db"
import { seed } from "@/lib/seed"
import type { Intent, SessionUser } from "@/lib/types"

// ── Pure detectors
for (const t of ["yes", "Yes!", "ok", "okay please", "haan", "haan ji", "ji", "theek hai", "confirm", "yes please confirm", "han kar do", "👍", "sure thanks"]) {
  if (t === "👍") continue // emoji alone isn't a word; goes to the AI
  assert.ok(isYes(t), `yes: ${t}`)
}
for (const t of ["okay what about Monday instead", "yes but at 11:30", "ok move it to friday", "g mujhe dentist chahiye", "good morning", "yesterday", "okay so cancel it"]) {
  assert.ok(!isYes(t), `not yes: ${t}`)
}
for (const t of ["no", "No.", "nahi", "rehne do", "cancel", "cancel it", "no thanks", "nahi chahiye"]) assert.ok(isNo(t), `no: ${t}`)
for (const t of ["cancel my appointment", "no I want Monday", "nadia ke paas", "not now, maybe Friday 11", "na Monday kar do"]) {
  assert.ok(!isNo(t), `not no: ${t}`)
}
for (const t of ["I have chest pain", "can't breathe", "seene mein dard hai", "abbu behosh ho gaye", "my father collapsed"]) assert.ok(isEmergency(t), `emergency: ${t}`)
for (const t of ["0300 1234567", "+92 300-1234567", "(0321) 7654321", "12345678"]) assert.ok(looksLikePhone(t), `phone-like: ${t}`)
for (const t of ["Friday 11:00", "17 12", "book 0300 1234567", "yes"]) assert.ok(!looksLikePhone(t), `not phone-like: ${t}`)
for (const [t, n] of [["0300 1234567", "03001234567"], ["+92 300 1234567", "03001234567"], ["0092-321-7654321", "03217654321"], ["3001234567", "03001234567"]]) {
  assert.equal(normalizePhone(t), n, `phone: ${t}`)
}
for (const t of ["0423 1234567", "12345678", "0300 12345", "+1 415 555 0100", "0300 12345678"]) assert.equal(normalizePhone(t), null, `bad phone: ${t}`)
for (const t of ["book a checkup", "my chest x-ray report", "breathing exercises appointment"]) assert.ok(!isEmergency(t), `not emergency: ${t}`)

// ── Chat flow against the DB
const intent = (i: Partial<Intent>): Intent => ({ action: "book", appointmentId: null, doctorId: null, date: null, time: null, reply: null, ...i })
const last = async (u: SessionUser) => (await chatHistory(u.id)).at(-1)!

async function user(email: string): Promise<SessionUser> {
  const [u] = await sql<SessionUser[]>`select id, email, name, role, doctor_id as "doctorId", phone from users where email = ${email}`
  return u
}

async function main() {
  await seed()
  const [bilal, hira, usama] = await Promise.all(["bilal", "hira", "usama"].map((n) => user(`${n}@shifacare.example`)))
  const [bAppt] = await myAppointments(bilal.id) // Nadia Thu 17 Dec 11:00

  // Patient can't be in two places at once: Amna also works Thu 11:00
  await replyWithSchedule(bilal, intent({ doctorId: 3, date: "2026-12-17", time: "11:00" }))
  // (Rabia holds Amna Thu 11:00 in the seed, so try 11:30 for Bilal with Nadia first, then Amna 11:30)
  await replyWithSchedule(bilal, intent({ action: "reschedule", appointmentId: bAppt.id, date: "2026-12-17", time: "11:30" }))
  const moveCard = (await last(bilal)).card!
  assert.ok((await confirmAndReply(bilal, moveCard.proposalId), (await last(bilal)).kind === "success"))
  await replyWithSchedule(bilal, intent({ doctorId: 3, date: "2026-12-17", time: "11:30" }))
  let m = await last(bilal)
  assert.match(m.content, /already have an appointment with Dr\. Nadia Rehman on Thursday 17 December 2026 at 11:30/)
  assert.equal(m.card, null, "no proposal for a clash")

  // Reschedule to the same time it already is
  await replyWithSchedule(bilal, intent({ action: "reschedule", appointmentId: bAppt.id, date: "2026-12-17", time: "11:30" }))
  assert.match((await last(bilal)).content, /already on Thursday 17 December 2026 at 11:30/)

  // Availability on a past date / closed day
  await replyWithSchedule(bilal, intent({ action: "availability", doctorId: 1, date: "2026-12-10" }))
  assert.match((await last(bilal)).content, /already passed/)
  await replyWithSchedule(bilal, intent({ action: "availability", doctorId: 1, date: "2026-12-19" }))
  m = await last(bilal)
  assert.match(m.content, /closed on Saturday 19 December 2026/)
  assert.equal(m.offerAction, "book")
  assert.ok(m.alternatives!.length > 0)

  // Missing doctor / date → ask, no proposal
  await replyWithSchedule(hira, intent({ date: "2026-12-18", time: "11:00" }))
  assert.match((await last(hira)).content, /Which doctor/)
  await replyWithSchedule(hira, intent({ doctorId: 2 }))
  assert.match((await last(hira)).content, /Which day would you like to see Dr\. Kashif Mir\?/)

  // Reschedule / cancel with no appointments
  await replyWithSchedule(hira, intent({ action: "cancel" }))
  assert.match((await last(hira)).content, /don't have any booked appointments/)

  // Chips: a slot offered to Bilal can't be used by Hira; a slot never offered is rejected
  const offered = await last(bilal) // Saturday alternatives above
  await assert.rejects(pickOfferedSlot(hira, offered.id, offered.alternatives![0].start), /no longer available/)
  await assert.rejects(pickOfferedSlot(bilal, offered.id, "2026-12-21T12:30"), /no longer available/)
  const picked = await pickOfferedSlot(bilal, offered.id, offered.alternatives![0].start)
  assert.equal(picked.action, "book")
  assert.equal(picked.doctorId, 1)

  // Phone is optional: booking works without one; after a confirmed booking the bot offers to take it
  await replyWithSchedule(hira, intent({ doctorId: 1, date: "2026-12-21", time: "09:00" }))
  assert.ok(!(await last(hira)).card, "(closed hour — no card)")
  await replyWithSchedule(hira, intent({ doctorId: 3, date: "2026-12-22", time: "11:00" }))
  m = await last(hira)
  assert.ok(m.card, "booking card without a phone on file")
  await confirmAndReply(hira, m.card!.proposalId)
  const afterBook = await chatHistory(hira.id)
  assert.match(afterBook.at(-2)!.content, /^Booked!/)
  assert.equal(afterBook.at(-1)!.content, PHONE_ASK, "optional phone offer after a booking")
  await savePhoneAndReply(hira, "12345678")
  m = await last(hira)
  assert.equal(m.kind, "error")
  assert.match(m.content, /doesn't look like a Pakistani mobile/)
  assert.equal((await user(hira.email)).phone, null)
  await savePhoneAndReply(hira, "0300-1234567")
  assert.equal((await user(hira.email)).phone, "03001234567")
  assert.equal((await user(usama.email)).phone, null, "only the session patient's phone changes")
  assert.match((await last(hira)).content, /^Thanks, saved 0300 1234567\./)
  const amnaAppt = (await myAppointments(hira.id)).find((a) => a.doctorId === 3)!
  await replyWithSchedule(hira, intent({ action: "cancel", appointmentId: amnaAppt.id }))
  await confirmAndReply(hira, (await last(hira)).card!.proposalId)

  // Two cards: the older one is cancelled when a newer one is made; confirming it changes nothing
  await replyWithSchedule(hira, intent({ doctorId: 1, date: "2026-12-21", time: "10:00" }))
  const oldCard = (await last(hira)).card!
  await replyWithSchedule(hira, intent({ doctorId: 1, date: "2026-12-21", time: "10:30" }))
  const newCard = (await last(hira)).card!
  await confirmAndReply(hira, oldCard.proposalId)
  assert.match((await last(hira)).content, /cancelled, so nothing was changed/)
  assert.equal((await myAppointments(hira.id)).filter((a) => a.status === "BOOKED").length, 0)
  await confirmAndReply(hira, newCard.proposalId)
  assert.equal((await last(hira)).kind, "success")
  await confirmAndReply(hira, newCard.proposalId)
  assert.match((await last(hira)).content, /already confirmed/)
  assert.equal((await myAppointments(hira.id)).filter((a) => a.status === "BOOKED").length, 1, "double confirm books once")

  // Cancel button after confirm doesn't claim "nothing changed"
  await cancelAndReply(hira, newCard.proposalId)
  assert.match((await last(hira)).content, /no longer open/)

  // Another patient's slot is "booked" without saying by whom
  await replyWithSchedule(usama, intent({ doctorId: 1, date: "2026-12-21", time: "10:30" }))
  m = await last(usama)
  assert.equal(m.kind, "error")
  assert.doesNotMatch(m.content, /Hira|Siddiqui/)

  // Cancel flow frees the slot
  const [hAppt] = await myAppointments(hira.id)
  await replyWithSchedule(hira, intent({ action: "cancel", appointmentId: hAppt.id }))
  await confirmAndReply(hira, (await last(hira)).card!.proposalId)
  assert.equal((await myAppointments(hira.id))[0].status, "CANCELLED")
  await savePhoneAndReply(usama, "+92 321 7654321") // no pending ask → just saved, no re-run
  assert.match((await last(usama)).content, /^Thanks, saved 0321 7654321\. The clinic can now reach you\.$/)
  await replyWithSchedule(usama, intent({ doctorId: 1, date: "2026-12-21", time: "10:30" }))
  assert.ok((await last(usama)).card, "freed slot can be booked")

  // Phones never leak to another patient; staff (allAppointments) see them
  for (const msg of await chatHistory(usama.id)) assert.doesNotMatch(msg.content, /1234567/, "Hira's phone not in Usama's chat")
  for (const a of await myAppointments(usama.id)) assert.ok(!("patientPhone" in a), "patient view has no phone field")
  const staff = await allAppointments({})
  assert.ok(staff.some((a) => a.patientName === hira.name && a.patientPhone === "03001234567"))

  // Someone else's appointment id is ignored (falls back to the patient's own single appointment)
  await replyWithSchedule(usama, intent({ action: "cancel", appointmentId: bAppt.id }))
  m = await last(usama)
  assert.match(m.content, /Dr\. Kashif Mir/, "uses Usama's own appointment, not Bilal's")

  // ── Conversations ("New chat")
  const bilalChat1 = await currentConversationId(bilal.id)
  await replyWithSchedule(bilal, intent({ action: "reschedule", appointmentId: bAppt.id, date: "2026-12-21", time: "11:30" }))
  const openCard = (await last(bilal)).card!
  await replyWithSchedule(bilal, intent({ action: "availability", doctorId: 1, date: "2026-12-22" }))
  const oldOffer = await last(bilal)
  const bilalChat2 = await startNewChat(bilal.id)
  assert.notEqual(bilalChat2, bilalChat1)
  assert.equal(await startNewChat(bilal.id), bilalChat2, "empty chat is reused, not duplicated")
  assert.equal((await chatHistory(bilal.id)).length, 0, "new chat starts empty")
  assert.equal((await recentForAI(bilal.id)).length, 0, "AI context starts clean")
  assert.ok((await chatHistory(bilal.id, bilalChat1)).length > 5, "old chat is saved")
  await confirmAndReply(bilal, openCard.proposalId)
  assert.match((await last(bilal)).content, /cancelled, so nothing was changed/, "New chat closed the open card")
  assert.equal((await myAppointments(bilal.id)).find((a) => a.id === bAppt.id)!.start, "2026-12-17T11:30")
  await assert.rejects(pickOfferedSlot(bilal, oldOffer.id, oldOffer.alternatives![0].start), /no longer available/, "old chat chips are dead")
  const convs = await listConversations(bilal.id)
  assert.equal(convs[0].id, bilalChat2)
  assert.ok(convs[0].current && !convs[1].current)
  assert.equal((await chatHistory(hira.id, bilalChat1)).length, 0, "another patient's chat id shows nothing")
  // Continue the old chat: it becomes current, AI sees its messages again; then New chat makes a fresh one.
  await openChat(bilal.id, bilalChat1)
  assert.equal(await currentConversationId(bilal.id), bilalChat1)
  assert.ok((await recentForAI(bilal.id)).length > 0, "resumed chat gives the AI its context back")
  assert.equal((await listConversations(bilal.id))[0].id, bilalChat1, "resumed chat moves to the top")
  const bilalChat3 = await startNewChat(bilal.id)
  assert.ok(bilalChat3 !== bilalChat1 && bilalChat3 !== bilalChat2)
  await openChat(bilal.id, bilalChat1)
  assert.equal(await startNewChat(bilal.id), bilalChat3, "an empty chat is reused instead of making another")
  await assert.rejects(openChat(hira.id, bilalChat1), /not found/, "can't open another patient's chat")
  assert.ok((await myAppointments(bilal.id))[0].history!.length >= 1, "own appointments carry history")

  await seed()
  assert.equal((await user(hira.email)).phone, null, "reset clears phones")
  console.log("chat test: all passed")
  await sql.end()
}

main().catch(async (e) => {
  console.error(e)
  await sql.end()
  process.exit(1)
})
