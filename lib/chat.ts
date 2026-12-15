// Chat storage + turning an Intent into a DB-checked reply. Queries follow DB.md §7.
import {
  addDays, ALTERNATIVE_HORIZON_DAYS, CLINIC_TODAY, checkRules, doctorById, DOCTORS, formatFull, formatPhone, formatShort, freeTimesOn,
  rankAlternatives,
  workDaysText,
} from "@/lib/clinic"
import {
  bookedSet, cancelProposal, confirmProposal, createProposal, myAppointments, pendingProposalId, validateSlot, type Offer,
} from "@/lib/booking"
import { sql } from "@/lib/db"
import { HttpError } from "@/lib/http"
import type { Appointment, ChatMessage, Intent, MessageKind, SessionUser, Slot } from "@/lib/types"

// ── Storage ───────────────────────────────────────────────────────────────────

interface SaveOptions {
  kind?: MessageKind
  proposalId?: number
  offer?: Offer | null
  slots?: Slot[]
}

// ── Conversations: the current chat is the one opened most recently ───────────

export async function currentConversationId(patientId: number) {
  const [c] = await sql<{ id: number }[]>`
    select id from conversations where patient_id = ${patientId} order by opened_at desc, id desc limit 1`
  if (c) return c.id
  const [n] = await sql<{ id: number }[]>`insert into conversations (patient_id) values (${patientId}) returning id`
  return n.id
}

/** Closes any open confirm card, so a card can only be confirmed in the chat that is open. */
async function closeOpenCard(patientId: number) {
  const pending = await pendingProposalId(patientId)
  if (pending) await cancelProposal(patientId, pending)
}

/** "New chat": reuses an empty chat if there is one (no clutter), else starts a fresh thread. */
export async function startNewChat(patientId: number) {
  const [empty] = await sql<{ id: number }[]>`
    select id from conversations c where patient_id = ${patientId}
      and not exists (select 1 from chat_messages m where m.conversation_id = c.id)
    order by id desc limit 1`
  if (empty?.id === (await currentConversationId(patientId))) return empty.id // already fresh
  await closeOpenCard(patientId)
  if (empty) return openChat(patientId, empty.id)
  const [c] = await sql<{ id: number }[]>`insert into conversations (patient_id) values (${patientId}) returning id`
  return c.id
}

/** Continue a saved chat: it becomes the current one (its last messages go back to the AI). */
export async function openChat(patientId: number, conversationId: number) {
  if (conversationId === (await currentConversationId(patientId))) return conversationId
  const [c] = await sql<{ id: number }[]>`select id from conversations where id = ${conversationId} and patient_id = ${patientId}`
  if (!c) throw new HttpError(404, "That chat was not found.")
  await closeOpenCard(patientId)
  await sql`update conversations set opened_at = now() where id = ${conversationId}`
  return conversationId
}

export interface ConversationSummary { id: number; title: string; messages: number; startedAt: string; current: boolean }

/** The patient's chats, most recently opened first. Title = first thing they typed (derived, not stored). */
export async function listConversations(patientId: number) {
  const current = await currentConversationId(patientId)
  const rows = await sql<Omit<ConversationSummary, "current">[]>`
    select c.id, coalesce(f.content, 'New chat') as title, coalesce(n.messages, 0)::int as messages,
           to_char(c.created_at at time zone 'Asia/Karachi', 'DD Mon, HH24:MI') as "startedAt"
    from conversations c
    left join lateral (select content from chat_messages m where m.conversation_id = c.id and m.sender = 'user'
                       order by m.id limit 1) f on true
    left join lateral (select count(*) as messages from chat_messages m where m.conversation_id = c.id) n on true
    where c.patient_id = ${patientId}
    order by c.opened_at desc, c.id desc
    limit 30`
  return rows.map((r) => ({ ...r, title: r.title.length > 48 ? `${r.title.slice(0, 48)}…` : r.title, current: r.id === current }))
}

export async function saveMessage(patientId: number, sender: "user" | "assistant", content: string, o: SaveOptions = {}) {
  const offer = o.slots?.length ? o.offer : null
  const conversationId = await currentConversationId(patientId)
  await sql.begin(async (tx) => {
    const [m] = await tx<{ id: number }[]>`
      insert into chat_messages (patient_id, conversation_id, sender, kind, content, proposal_id, offer_action, offer_appointment_id)
      values (${patientId}, ${conversationId}, ${sender}, ${o.kind ?? "normal"}, ${content}, ${o.proposalId ?? null},
              ${offer?.action ?? null}, ${offer?.action === "reschedule" ? offer.appointmentId : null})
      returning id`
    for (const s of o.slots ?? []) {
      await tx`insert into offered_slots (message_id, doctor_id, start) values (${m.id}, ${s.doctorId}, ${s.start}::timestamp)`
    }
  })
}

const say = (p: number, content: string, o?: SaveOptions) => saveMessage(p, "assistant", content, o)

export const HISTORY_LIMIT = 50 // messages shown on screen; the AI sees fewer (recentForAI)

/** Last HISTORY_LIMIT messages of one chat (default: current), oldest first, with cards and offered slots. */
export async function chatHistory(patientId: number, conversationId?: number) {
  const conv = conversationId ?? (await currentConversationId(patientId))
  return sql<ChatMessage[]>`
    select * from (
    select m.id, m.sender as role, m.kind, m.content, m.offer_action as "offerAction",
           case when p.id is null then null else json_build_object(
             'proposalId', p.id, 'action', p.action, 'status', p.status,
             'doctorName', coalesce(pd.name, ad.name),
             'oldStart', to_char(p.old_start, 'YYYY-MM-DD"T"HH24:MI'),
             'newStart', to_char(p.new_start, 'YYYY-MM-DD"T"HH24:MI')) end as card,
           (select json_agg(json_build_object('doctorId', s.doctor_id,
                     'start', to_char(s.start, 'YYYY-MM-DD"T"HH24:MI')) order by s.start)
            from offered_slots s where s.message_id = m.id) as alternatives
    from chat_messages m
    left join proposals p on p.id = m.proposal_id
    left join doctors pd on pd.id = p.doctor_id
    left join appointments pa on pa.id = p.appointment_id
    left join doctors ad on ad.id = pa.doctor_id
    where m.patient_id = ${patientId} and m.conversation_id = ${conv}
    order by m.id desc
    limit ${HISTORY_LIMIT}
    ) recent order by id`
}

/** Last n messages as LLM chat turns (oldest first). */
export async function recentForAI(patientId: number, n = 10) {
  const conv = await currentConversationId(patientId) // a new chat starts with a clean slate for the AI
  const rows = await sql<{ role: "user" | "assistant"; content: string }[]>`
    select sender as role, content from chat_messages
    where patient_id = ${patientId} and conversation_id = ${conv} order by id desc limit ${n}`
  return rows.reverse()
}

// ── Quick detectors (no AI call) ──────────────────────────────────────────────

// The WHOLE message must be a plain yes/no (plus filler like "please", "ji", "kar do"). Anything more —
// "okay what about Monday instead", "cancel my appointment" — goes to the AI, never auto-confirms.
const FILLER = String.raw`(?:\s+(?:please|pls|thanks|thank you|ji|jee|g|haan|han|sure|kar do|kardo|kar dein|kardein|karo|it|that|bilkul|theek hai|thik hai|sahi hai|go ahead|confirm|confirmed))*`
const YES = new RegExp(String.raw`^(?:yes|yeah|yep|yup|ok|okay|k|sure|confirm|confirmed|haan|han|ji|jee|ji haan|g|theek hai|thik hai|theek|thik|done|go ahead|please do|book it|do it|perfect|great|sahi hai|bilkul)${FILLER}[\s.!👍]*$`, "i")
const NO = new RegExp(String.raw`^(?:no|nope|nah|nahi|nahin|na|cancel|cancel it|don'?t|leave it|rehne do|rehnay do|mat karo|not now|no thanks|nahi chahiye)${FILLER}[\s.!]*$`, "i")
export const isYes = (t: string) => YES.test(t.trim())
export const isNo = (t: string) => NO.test(t.trim())

const EMERGENCY =
  /chest pain|can'?t breathe|cannot breathe|can not breathe|difficulty breathing|trouble breathing|not breathing|unconscious|fainted|heavy bleeding|bleeding heavily|heart attack|stroke|seizure|seene (mein|me|main) dard|saans (nahi|nahin|nai|lene)|behosh|dil ka dora|khoon (beh|bahut)|not responding|collapsed/i
export const isEmergency = (t: string) => EMERGENCY.test(t)

export const EMERGENCY_REPLY =
  "This sounds like an emergency. Please call 1122 right now or go to the nearest emergency department. I can't arrange emergency care through this chat, and I haven't booked anything."

// A message that is only a phone number (digits with spaces, dashes, +, brackets; 7+ digits) is handled here, not by the AI.
export const looksLikePhone = (t: string) => /^[\d\s+\-()]+$/.test(t.trim()) && t.replace(/\D/g, "").length >= 7
/** Pakistani mobile → "03XXXXXXXXX", or null. Accepts 0300…, +92 300…, 0092 300…, 92 300…, 300…. */
export function normalizePhone(t: string) {
  const m = t.replace(/[\s\-()]/g, "").match(/^(?:\+92|0092|92|0)?(3\d{9})$/)
  return m ? `0${m[1]}` : null
}

export const PHONE_ASK = "Before I book, what mobile number can the clinic reach you on? (e.g. 0300 1234567)"
const PHONE_INVALID = "That doesn't look like a Pakistani mobile number. Please send it like 0300 1234567 (11 digits starting with 03)."

async function myPhone(patientId: number) {
  const [u] = await sql<{ phone: string | null }[]>`select phone from users where id = ${patientId}`
  return u?.phone ?? null
}

/** Saves the session patient's phone. If the bot had just asked for it before a booking, re-runs that booking. */
export async function savePhoneAndReply(user: SessionUser, text: string) {
  const phone = normalizePhone(text)
  if (!phone) return say(user.id, PHONE_INVALID, { kind: "error" })
  await sql`update users set phone = ${phone} where id = ${user.id} and role = 'patient'`
  const [ask] = await sql<{ content: string; doctorId: number | null; start: string | null }[]>`
    select m.content, s.doctor_id as "doctorId", to_char(s.start, 'YYYY-MM-DD"T"HH24:MI') as start
    from chat_messages m left join offered_slots s on s.message_id = m.id
    where m.patient_id = ${user.id} and m.conversation_id = ${await currentConversationId(user.id)} and m.sender = 'assistant'
      and m.content <> ${PHONE_INVALID}
    order by m.id desc limit 1`
  if (ask?.content !== PHONE_ASK || !ask.start) {
    return say(user.id, `Thanks, saved ${formatPhone(phone)}. Which doctor, day and time would you like to book?`, { kind: "success" })
  }
  await say(user.id, `Thanks, saved ${formatPhone(phone)}.`, { kind: "success" })
  const [date, time] = ask.start.split("T")
  return replyWithSchedule(user, { action: "book", appointmentId: null, doctorId: ask.doctorId, date, time, reply: null })
}

// ── Text helpers ──────────────────────────────────────────────────────────────

const slotList = (slots: Slot[]) => slots.map((s) => formatShort(s.start)).join(", ")

function appointmentsText(appts: Appointment[]) {
  const booked = appts.filter((a) => a.status === "BOOKED")
  if (!booked.length) return "You don't have any booked appointments right now."
  return `Your appointments:\n${booked.map((a) => `• ${a.doctorName} (${a.speciality}) — ${formatFull(a.start)}`).join("\n")}`
}

const WHICH_DOCTOR = `Which doctor would you like? ${DOCTORS.map((d) => `${d.name} (${d.speciality})`).join(", ")}.`

/** Shown while /api/chat/check runs. */
export function loadingTextFor(intent: Intent, appts: Appointment[]) {
  if (intent.action === "cancel") return "Looking up your appointment…"
  const appt = intent.action === "reschedule" ? pickAppointment(intent, appts) : null
  const doctor = doctorById(intent.doctorId ?? appt?.doctorId ?? 0)
  const date = intent.date ?? appt?.start.slice(0, 10)
  if (doctor && date) return `Checking ${doctor.name}'s availability on ${formatFull(date)}…`
  if (doctor) return `Checking ${doctor.name}'s schedule…`
  return "Checking the schedule…"
}

function pickAppointment(intent: Intent, appts: Appointment[]) {
  const booked = appts.filter((a) => a.status === "BOOKED")
  return booked.find((a) => a.id === intent.appointmentId) ?? (booked.length === 1 ? booked[0] : null)
}

// ── Replies that don't need the schedule ──────────────────────────────────────

export async function replyWithoutSchedule(user: SessionUser, intent: Intent) {
  const p = user.id
  switch (intent.action) {
    case "emergency":
      return say(p, EMERGENCY_REPLY, { kind: "emergency" })
    case "refuse":
      return say(
        p,
        `${intent.reply ?? "Sorry, I can't help with that. I can only help with your own appointments."}\n\n${appointmentsText(await myAppointments(p))}`,
      )
    case "list":
      return say(p, appointmentsText(await myAppointments(p)))
    default:
      return say(p, intent.reply ?? "I can book, move or cancel appointments. Which doctor, day and time would you like?")
  }
}

// ── Replies that check the schedule (book / reschedule / cancel / availability) ─

export async function replyWithSchedule(user: SessionUser, intent: Intent) {
  const p = user.id
  const appts = await myAppointments(p)

  if (intent.action === "cancel" || intent.action === "reschedule") {
    const booked = appts.filter((a) => a.status === "BOOKED")
    const appt = pickAppointment(intent, appts)
    if (!booked.length) return say(p, "You don't have any booked appointments to change. Would you like to book one?")
    if (!appt) {
      return say(p, `Which appointment do you mean?\n${booked.map((a) => `• ${a.doctorName} — ${formatFull(a.start)}`).join("\n")}`)
    }

    if (intent.action === "cancel") {
      const proposalId = await createProposal({ patientId: p, action: "cancel", appointmentId: appt.id, oldStart: appt.start })
      return say(p, `Cancel your appointment with ${appt.doctorName} on ${formatFull(appt.start)}?`, { proposalId })
    }

    if (!intent.date && !intent.time) return say(p, `When would you like to move your appointment with ${appt.doctorName} to?`)
    const date = intent.date ?? appt.start.slice(0, 10)
    const time = intent.time ?? appt.start.slice(11, 16)
    const newStart = `${date}T${time}`
    if (newStart === appt.start) return say(p, `Your appointment with ${appt.doctorName} is already on ${formatFull(newStart)}.`)

    const offer: Offer = { action: "reschedule", appointmentId: appt.id }
    const check = await validateSlot(appt.doctorId, date, time)
    if (!check.ok) return offerAlternatives(p, check.reason, check.alternatives, offer, check.code === "taken")
    const clash = ownClash(appts, newStart, appt.id)
    if (clash) return say(p, clash, { kind: "error" })
    const proposalId = await createProposal({ patientId: p, action: "reschedule", appointmentId: appt.id, oldStart: appt.start, newStart })
    return say(
      p,
      `${formatFull(newStart)} is free with ${appt.doctorName}. Move your appointment from ${formatFull(appt.start)} to ${formatFull(newStart)}?`,
      { proposalId },
    )
  }

  // book / availability
  const doctor = doctorById(intent.doctorId ?? 0)
  if (!doctor) return say(p, WHICH_DOCTOR)
  if (!intent.date) {
    return say(p, `Which day would you like to see ${doctor.name}? ${doctor.name} works ${workDaysText(doctor)}, ${doctor.start}–${doctor.end}.`)
  }
  const offer: Offer = { action: "book", appointmentId: null }

  if (intent.date < CLINIC_TODAY) return say(p, `${formatFull(intent.date)} has already passed. Which upcoming day would you like?`)
  if (!intent.time) {  // "is she free Thursday?" lists times; with a time it checks that slot like a booking (still needs Confirm)
    const rules = checkRules(doctor.id, intent.date, doctor.start)
    const booked = await bookedSet(doctor.id, intent.date, addDays(intent.date, ALTERNATIVE_HORIZON_DAYS + 1))
    if (!rules.ok && rules.code !== "past") {
      return offerAlternatives(p, rules.reason, rankAlternatives(doctor.id, intent.date, null, booked), offer, false)
    }
    const free = freeTimesOn(doctor.id, intent.date, booked)
    if (!free.length) {
      return offerAlternatives(p, `${doctor.name} has no free times left on ${formatFull(intent.date)}.`, rankAlternatives(doctor.id, intent.date, null, booked), offer, false)
    }
    const slots = free.map((t) => ({ doctorId: doctor.id, start: `${intent.date}T${t}` }))
    return say(p, `${doctor.name} has these free times on ${formatFull(intent.date)}: ${free.join(", ")}. Which one would you like?`, { offer, slots })
  }

  const check = await validateSlot(doctor.id, intent.date, intent.time)
  if (!check.ok) return offerAlternatives(p, check.reason, check.alternatives, offer, check.code === "taken")
  const newStart = `${intent.date}T${intent.time}`
  const clash = ownClash(appts, newStart, null)
  if (clash) return say(p, clash, { kind: "error" })
  // The requested slot rides along as a chip, so it is re-run once the number is saved (savePhoneAndReply).
  if (!(await myPhone(p))) return say(p, PHONE_ASK, { offer, slots: [{ doctorId: doctor.id, start: newStart }] })
  const proposalId = await createProposal({ patientId: p, action: "book", doctorId: doctor.id, newStart })
  return say(p, `${formatFull(newStart)} is free with ${doctor.name}. Book this appointment?`, { proposalId })
}

/** A patient can't be in two places at once (e.g. Dr. Nadia and Dr. Amna both at Thu 11:00). */
function ownClash(appts: Appointment[], start: string, ignoreId: number | null) {
  const a = appts.find((x) => x.status === "BOOKED" && x.start === start && x.id !== ignoreId)
  return a ? `You already have an appointment with ${a.doctorName} on ${formatFull(start)}. Please pick a different time.` : null
}

function offerAlternatives(p: number, reason: string, slots: Slot[], offer: Offer, isError: boolean) {
  const text = slots.length
    ? `${reason} The nearest free times are: ${slotList(slots)}. Would you like one of these?`
    : `${reason} I couldn't find a free time in the next two weeks.`
  return say(p, text, { kind: isError ? "error" : "normal", offer, slots })
}

// ── Confirm / cancel / pick ───────────────────────────────────────────────────

export async function confirmAndReply(user: SessionUser, proposalId: number) {
  const r = await confirmProposal(user.id, proposalId)
  if (r.ok) return say(user.id, r.message, { kind: "success" })
  const text = r.alternatives.length ? `${r.reason} The nearest free times are: ${slotList(r.alternatives)}.` : r.reason
  return say(user.id, text, { kind: "error", offer: r.offer, slots: r.alternatives })
}

export async function cancelAndReply(user: SessionUser, proposalId: number) {
  if (!(await cancelProposal(user.id, proposalId))) return say(user.id, "That request is no longer open.")
  return say(user.id, "Okay, I haven't changed anything. Anything else I can help with?")
}

/** A chip click: the slot must have been offered in this patient's message. Rebuilds the request from the DB. */
export async function pickOfferedSlot(user: SessionUser, messageId: number, start: string): Promise<Intent> {
  const [row] = await sql<{ action: "book" | "reschedule"; appointmentId: number | null; doctorId: number; start: string }[]>`
    select m.offer_action as action, m.offer_appointment_id as "appointmentId", s.doctor_id as "doctorId",
           to_char(s.start, 'YYYY-MM-DD"T"HH24:MI') as start
    from chat_messages m join offered_slots s on s.message_id = m.id
    where m.id = ${messageId} and m.patient_id = ${user.id} and m.offer_action is not null and s.start = ${start}::timestamp
      and m.conversation_id = ${await currentConversationId(user.id)}`
  if (!row) throw new HttpError(404, "That option is no longer available.")
  await saveMessage(user.id, "user", `I'll take ${formatFull(row.start)}.`)
  return {
    action: row.action,
    appointmentId: row.appointmentId,
    doctorId: row.doctorId,
    date: row.start.slice(0, 10),
    time: row.start.slice(11, 16),
    reply: null,
  }
}
