// All appointment reads/writes. Queries follow DB.md §7. Clinic rules come from lib/clinic.ts.
import {
  addDays, ALTERNATIVE_HORIZON_DAYS, checkRules, CLINIC_TODAY, doctorById, formatFull, rankAlternatives, type RuleCode,
} from "@/lib/clinic"
import { sql } from "@/lib/db"
import { HttpError } from "@/lib/http"
import type { Appointment, Slot } from "@/lib/types"

// ── Reads ─────────────────────────────────────────────────────────────────────

// Change history of one appointment as JSON (who = the changer's role, never their name).
const historyJoin = sql`
    left join lateral (
      select json_agg(json_build_object(
               'action', c.action,
               'oldStart', to_char(c.old_start, 'YYYY-MM-DD"T"HH24:MI'),
               'newStart', to_char(c.new_start, 'YYYY-MM-DD"T"HH24:MI'),
               'by', cu.role) order by c.changed_at) as history
      from change_log c join users cu on cu.id = c.changed_by
      where c.appointment_id = a.id
    ) h on true`

/** The patient's own appointments with their history, booked first. */
export function myAppointments(patientId: number) {
  return sql<Appointment[]>`
    select a.id, a.doctor_id as "doctorId", d.name as "doctorName", d.speciality, u.name as "patientName",
           to_char(a.start, 'YYYY-MM-DD"T"HH24:MI') as start, a.status, a.reason,
           coalesce(h.history, '[]') as history
    from appointments a join doctors d on d.id = a.doctor_id join users u on u.id = a.patient_id
    ${historyJoin}
    where a.patient_id = ${patientId}
    order by a.status = 'CANCELLED', a.start`
}

/** Every appointment with its change history (reception, or one doctor). */
export function allAppointments(filter: { doctorId?: number | null; date?: string | null }) {
  return sql<Appointment[]>`
    select a.id, a.doctor_id as "doctorId", d.name as "doctorName", d.speciality, u.name as "patientName",
           u.phone as "patientPhone",
           to_char(a.start, 'YYYY-MM-DD"T"HH24:MI') as start, a.status, a.reason,
           coalesce(h.history, '[]') as history
    from appointments a
    join users u on u.id = a.patient_id
    join doctors d on d.id = a.doctor_id
    ${historyJoin}
    where true
      ${filter.doctorId ? sql`and a.doctor_id = ${filter.doctorId}` : sql``}
      ${filter.date ? sql`and a.start::date = ${filter.date}::date` : sql``}
    order by a.start, d.name`
}

/** Booked starts ("YYYY-MM-DDTHH:MM") for a doctor in [from, to). */
export async function bookedSet(doctorId: number, from: string, to: string) {
  const rows = await sql<{ start: string }[]>`
    select to_char(start, 'YYYY-MM-DD"T"HH24:MI') as start from appointments
    where doctor_id = ${doctorId} and status = 'BOOKED'
      and start >= ${from}::timestamp and start < ${to}::timestamp`
  return new Set(rows.map((r) => r.start))
}

// ── Validation ────────────────────────────────────────────────────────────────

export type SlotCheck =
  | { ok: true }
  | { ok: false; code: RuleCode | "taken"; reason: string; alternatives: Slot[] }

/** Clinic rules + "is it free?" against the DB. On failure, includes real free alternatives. */
export async function validateSlot(doctorId: number, date: string, time: string): Promise<SlotCheck> {
  const from = date < CLINIC_TODAY ? CLINIC_TODAY : date
  const booked = await bookedSet(doctorId, from, addDays(from, ALTERNATIVE_HORIZON_DAYS + 1))
  const alternatives = () => rankAlternatives(doctorId, date, time, booked)

  const rules = checkRules(doctorId, date, time)
  if (!rules.ok) return { ...rules, alternatives: alternatives() }
  if (booked.has(`${date}T${time}`)) {
    return {
      ok: false,
      code: "taken",
      reason: `${formatFull(`${date}T${time}`)} with ${doctorById(doctorId)!.name} is already booked.`,
      alternatives: alternatives(),
    }
  }
  return { ok: true }
}

// ── Proposals (nothing changes until confirmProposal) ────────────────────────

export interface NewProposal {
  patientId: number
  action: "book" | "reschedule" | "cancel"
  appointmentId?: number | null // reschedule / cancel
  doctorId?: number | null // book
  oldStart?: string | null // reschedule / cancel: snapshot of current start
  newStart?: string | null // book / reschedule
}

/** Replaces any open proposal for this patient; returns the new proposal id. */
export async function createProposal(p: NewProposal) {
  return sql.begin(async (tx) => {
    await tx`update proposals set status = 'CANCELLED' where patient_id = ${p.patientId} and status = 'PENDING'`
    const [row] = await tx<{ id: number }[]>`
      insert into proposals (patient_id, action, appointment_id, doctor_id, old_start, new_start)
      values (${p.patientId}, ${p.action}, ${p.appointmentId ?? null}, ${p.doctorId ?? null},
              ${p.oldStart ?? null}::timestamp, ${p.newStart ?? null}::timestamp)
      returning id`
    return row.id
  })
}

export async function pendingProposalId(patientId: number) {
  const [row] = await sql<{ id: number }[]>`select id from proposals where patient_id = ${patientId} and status = 'PENDING'`
  return row?.id ?? null
}

/** Cancels the patient's pending proposal. Returns false if it wasn't pending. */
export async function cancelProposal(patientId: number, proposalId: number) {
  const rows = await sql`
    update proposals set status = 'CANCELLED'
    where id = ${proposalId} and patient_id = ${patientId} and status = 'PENDING' returning id`
  return rows.length > 0
}

export type Offer = { action: "book" | "reschedule"; appointmentId: number | null }
export type ConfirmResult =
  | { ok: true; message: string }
  | { ok: false; reason: string; alternatives: Slot[]; offer: Offer | null }

/** Applies a pending proposal in one transaction after re-validating. The only place appointments change. */
export async function confirmProposal(patientId: number, proposalId: number): Promise<ConfirmResult> {
  const [p] = await sql<
    { action: NewProposal["action"]; appointmentId: number | null; doctorId: number; oldStart: string | null; newStart: string | null; status: string }[]
  >`
    select p.action, p.appointment_id as "appointmentId", coalesce(p.doctor_id, a.doctor_id) as "doctorId",
           to_char(p.old_start, 'YYYY-MM-DD"T"HH24:MI') as "oldStart",
           to_char(p.new_start, 'YYYY-MM-DD"T"HH24:MI') as "newStart", p.status
    from proposals p left join appointments a on a.id = p.appointment_id
    where p.id = ${proposalId} and p.patient_id = ${patientId}`
  if (!p) throw new HttpError(404, "That request was not found.")
  if (p.status !== "PENDING") {
    return {
      ok: false,
      reason: p.status === "CONFIRMED" ? "This change was already confirmed." : "This request was cancelled, so nothing was changed.",
      alternatives: [],
      offer: null,
    }
  }

  const doctor = doctorById(p.doctorId)!.name
  const offer: Offer | null = p.action === "cancel" ? null : { action: p.action, appointmentId: p.appointmentId }
  const giveUp = async (reason: string, alternatives: Slot[] = []) => {
    await cancelProposal(patientId, proposalId)
    return { ok: false as const, reason, alternatives, offer: alternatives.length ? offer : null }
  }

  if (p.newStart) {
    const [date, time] = p.newStart.split("T")
    const check = await validateSlot(p.doctorId, date, time)
    if (!check.ok) return giveUp(check.reason, check.alternatives)
  }

  try {
    await sql.begin(async (tx) => {
      let appointmentId = p.appointmentId
      if (p.action === "book") {
        const [row] = await tx<{ id: number }[]>`
          insert into appointments (doctor_id, patient_id, start)
          values (${p.doctorId}, ${patientId}, ${p.newStart}::timestamp) returning id`
        appointmentId = row.id
      } else {
        // Requires the appointment to still be where the patient saw it (old_start) — stale proposals do nothing.
        const rows = await tx`
          update appointments set
            start = ${p.action === "reschedule" ? sql`${p.newStart}::timestamp` : sql`start`},
            status = ${p.action === "cancel" ? "CANCELLED" : "BOOKED"}
          where id = ${p.appointmentId} and patient_id = ${patientId} and status = 'BOOKED'
            and start = ${p.oldStart}::timestamp
          returning id`
        if (!rows.length) throw new HttpError(409, "Your appointment changed since this was suggested, so nothing was changed. Please ask again.")
      }
      const action = { book: "BOOKED", reschedule: "RESCHEDULED", cancel: "CANCELLED" }[p.action]
      await tx`
        insert into change_log (appointment_id, action, old_start, new_start, changed_by)
        values (${appointmentId}, ${action}, ${p.oldStart}::timestamp, ${p.newStart}::timestamp, ${patientId})`
      await tx`update proposals set status = 'CONFIRMED' where id = ${proposalId}`
    })
  } catch (e) {
    if (e instanceof HttpError && e.status === 409) return giveUp(e.message)
    if ((e as { code?: string }).code === "23505") {
      const [date, time] = p.newStart!.split("T")
      const again = await validateSlot(p.doctorId, date, time)
      return giveUp("Sorry, that slot was just taken by someone else. Nothing was changed.", again.ok ? [] : again.alternatives)
    }
    throw e
  }

  if (p.action === "book") return { ok: true, message: `Booked! You're seeing ${doctor} on ${formatFull(p.newStart!)}.` }
  if (p.action === "reschedule") {
    return { ok: true, message: `Done! Your appointment with ${doctor} is moved from ${formatFull(p.oldStart!)} to ${formatFull(p.newStart!)}.` }
  }
  return { ok: true, message: `Done. Your appointment with ${doctor} on ${formatFull(p.oldStart!)} is cancelled.` }
}
