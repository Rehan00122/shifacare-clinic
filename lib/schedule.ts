// Doctor working hours live in doctor_schedules; doctors edit their own. Rules read them via DOCTORS (lib/clinic.ts).
import { applyHours, CLINIC_NOW, DEFAULT_HOURS, type Hours, weekday } from "@/lib/clinic"
import { sql } from "@/lib/db"

/** Loads saved hours into DOCTORS. Called at the start of every API request and on pages that show hours. */
export async function loadHours() {
  const rows = await sql<Hours[]>`
    select doctor_id as id, array_agg(weekday order by weekday) as "workDays",
           to_char(min(start_time), 'HH24:MI') as start, to_char(max(end_time), 'HH24:MI') as "end"
    from doctor_schedules group by doctor_id`
  applyHours(rows.length ? rows : DEFAULT_HOURS)
}

/** Replaces one doctor's hours (same hours on every chosen day). Input must already be validated.
 *  Returns how many upcoming booked appointments now fall outside them — they stay booked. */
export async function saveHours(h: Hours) {
  await sql.begin(async (tx) => {
    await tx`delete from doctor_schedules where doctor_id = ${h.id}`
    await tx`insert into doctor_schedules ${tx(h.workDays.map((d) => ({ doctor_id: h.id, weekday: d, start_time: h.start, end_time: h.end })))}`
  })
  applyHours([h])
  const booked = await sql<{ start: string }[]>`
    select to_char(start, 'YYYY-MM-DD"T"HH24:MI') as start from appointments
    where doctor_id = ${h.id} and status = 'BOOKED' and start >= ${CLINIC_NOW}::timestamp`
  return booked.filter(({ start }) => {
    const [date, time] = start.split("T")
    return !h.workDays.includes(weekday(date)) || time < h.start || time >= h.end
  }).length
}
