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
export const CLINIC_DATE_LABEL = `${formatShort(CLINIC_TODAY)} ${CLINIC_TODAY.slice(0, 4)}`
