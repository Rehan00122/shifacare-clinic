// The ONLY place clinic time and doctor schedules are defined. See PROJECT.md §3 and §7.
// Times are Karachi-local strings: date "YYYY-MM-DD", time "HH:MM", slot "YYYY-MM-DDTHH:MM".

export const CLINIC_TODAY = process.env.CLINIC_TODAY ?? "2026-12-15"
export const CLINIC_NOW_TIME = "09:00"
export const CLINIC_NOW = `${CLINIC_TODAY}T${CLINIC_NOW_TIME}`
export const SLOT_MINUTES = 30

export interface Doctor {
  id: number
  name: string
  speciality: string
  workDays: number[] // ISO weekdays: 1 = Mon … 7 = Sun
  start: string // HH:MM
  end: string // HH:MM (closing; last slot = end - 30 min)
}

export const DOCTORS: Doctor[] = [
  { id: 1, name: "Dr. Nadia Rehman", speciality: "General Physician", workDays: [1, 2, 3, 4, 5], start: "10:00", end: "13:00" },
  { id: 2, name: "Dr. Kashif Mir", speciality: "Dentist", workDays: [1, 3, 5], start: "15:00", end: "18:00" },
  { id: 3, name: "Dr. Amna Farooq", speciality: "Paediatrician", workDays: [2, 4], start: "11:00", end: "14:00" },
]

export const doctorById = (id: number) => DOCTORS.find((d) => d.id === id)

export type Hours = Pick<Doctor, "workDays" | "start" | "end"> & { id: number }
/** The hours from PROJECT.md §3 — what Reset demo data restores. Copied before any doctor edits them. */
export const DEFAULT_HOURS: Hours[] = DOCTORS.map((d) => ({ id: d.id, workDays: [...d.workDays], start: d.start, end: d.end }))
/** Doctors can change their hours (stored in doctor_schedules); this puts them into DOCTORS so every rule below uses them. */
export function applyHours(rows: Hours[]) {
  for (const r of rows) {
    const d = doctorById(r.id)
    if (d && r.workDays.length) Object.assign(d, { workDays: [...r.workDays], start: r.start, end: r.end })
  }
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

// Date.UTC on the date string only, so the server's time zone never shifts a clinic date.
const toUtc = (date: string) => new Date(`${date}T00:00:00Z`)

/** ISO weekday, same as doctor_schedules.weekday: 1 = Monday … 7 = Sunday */
export const weekday = (date: string) => toUtc(date).getUTCDay() || 7

export function addDays(date: string, days: number) {
  const d = toUtc(date)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** "2026-12-18T11:00" → "Friday 18 December 2026 at 11:00" */
export function formatFull(slot: string) {
  const [date, time] = slot.split("T")
  const d = toUtc(date)
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}${time ? ` at ${time}` : ""}`
}

/** "2026-12-18T11:00" → "Fri 18 Dec 11:00" (chips, tables) */
export function formatShort(slot: string) {
  const [date, time] = slot.split("T")
  const d = toUtc(date)
  return `${WEEKDAYS[d.getUTCDay()].slice(0, 3)} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}${time ? ` ${time}` : ""}`
}

/** Shown in the top bar: "Tue 15 Dec 2026" */
/** "03001234567" → "0300 1234567" */
export const formatPhone = (p: string) => `${p.slice(0, 4)} ${p.slice(4)}`

export const CLINIC_DATE_LABEL = `${formatShort(CLINIC_TODAY)} ${CLINIC_TODAY.slice(0, 4)}`

// ── Slot rules (pure; DB checks live in lib/booking.ts) ───────────────────────

export const isDate = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(toUtc(s).getTime()) && toUtc(s).toISOString().startsWith(s)
export const isTime = (s: unknown): s is string => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s)

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
const dayName = (date: string) => WEEKDAYS[toUtc(date).getUTCDay()]
const ISO_DAY_NAMES = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

function joinAnd(items: string[]) {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`
}

/** "Monday, Wednesday and Friday" */
export const workDaysText = (doc: Doctor) => joinAnd(doc.workDays.map((d) => ISO_DAY_NAMES[d]))

/** Every bookable start time for a doctor: start … end - 30 min. */
export function slotTimes(doc: Doctor) {
  const times: string[] = []
  for (let m = toMin(doc.start); m + SLOT_MINUTES <= toMin(doc.end); m += SLOT_MINUTES) times.push(toTime(m))
  return times
}

export type RuleCode = "closed" | "not_working" | "off_grid" | "outside_hours" | "past"
export type RuleResult = { ok: true } | { ok: false; code: RuleCode; reason: string }

/** Working day, 30-min grid, inside hours, not in the past. Does NOT check whether the slot is taken. */
export function checkRules(doctorId: number, date: string, time: string): RuleResult {
  const doc = doctorById(doctorId)
  if (!doc) throw new Error(`Unknown doctor ${doctorId}`)
  const wd = weekday(date)
  if (wd >= 6) {
    return { ok: false, code: "closed", reason: `The clinic is closed on ${formatFull(date)}. We are open Monday to Friday.` }
  }
  if (!doc.workDays.includes(wd)) {
    return {
      ok: false,
      code: "not_working",
      reason: `${doc.name} does not see patients on ${dayName(date)}s — only on ${workDaysText(doc)}.`,
    }
  }
  if (toMin(time) % SLOT_MINUTES !== 0) {
    return { ok: false, code: "off_grid", reason: "Appointments start on the hour or half hour (for example 11:00 or 11:30)." }
  }
  const times = slotTimes(doc)
  if (!times.includes(time)) {
    return {
      ok: false,
      code: "outside_hours",
      reason: `${doc.name} sees patients ${doc.start}–${doc.end}; the last appointment starts at ${times.at(-1)}.`,
    }
  }
  if (`${date}T${time}` <= CLINIC_NOW) {
    return { ok: false, code: "past", reason: `${formatFull(`${date}T${time}`)} has already passed (clinic time is ${formatFull(CLINIC_NOW)}).` }
  }
  return { ok: true }
}

export const ALTERNATIVE_HORIZON_DAYS = 14

/** Free, future starts on one day (empty if the doctor doesn't work that day). */
export function freeTimesOn(doctorId: number, date: string, booked: Set<string>) {
  const doc = doctorById(doctorId)
  if (!doc || !doc.workDays.includes(weekday(date))) return []
  return slotTimes(doc).filter((t) => `${date}T${t}` > CLINIC_NOW && !booked.has(`${date}T${t}`))
}

/**
 * Nearest free slots: from the requested date (or today) forward, the first `maxDays` days that have
 * a free slot, and on each the `perDay` slots closest to the requested time. `booked` holds "YYYY-MM-DDTHH:MM".
 */
export function rankAlternatives(doctorId: number, date: string, time: string | null, booked: Set<string>, maxDays = 2, perDay = 2) {
  const doc = doctorById(doctorId)
  if (!doc) return []
  const from = date < CLINIC_TODAY ? CLINIC_TODAY : date
  const target = time && isTime(time) ? toMin(time) : toMin(doc.start)
  const out: { doctorId: number; start: string }[] = []
  let days = 0
  for (let i = 0; i < ALTERNATIVE_HORIZON_DAYS && days < maxDays; i++) {
    const d = addDays(from, i)
    const free = freeTimesOn(doctorId, d, booked)
    if (!free.length) continue
    const nearest = free
      .sort((a, b) => Math.abs(toMin(a) - target) - Math.abs(toMin(b) - target) || toMin(a) - toMin(b))
      .slice(0, perDay)
      .sort()
    out.push(...nearest.map((t) => ({ doctorId, start: `${d}T${t}` })))
    days++
  }
  return out
}
