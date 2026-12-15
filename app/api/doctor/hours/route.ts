import { requireRole } from "@/lib/auth"
import { HttpError, readJson, route } from "@/lib/http"
import { saveHours } from "@/lib/schedule"

const TIME = /^([01]\d|2[0-3]):(00|30)$/

/** A doctor changes their OWN hours (doctor id from the session). Same hours on each chosen weekday, Mon–Fri. */
export function POST(req: Request) {
  return route(async () => {
    const user = await requireRole("doctor")
    const { workDays, start, end } = await readJson<{ workDays?: unknown; start?: unknown; end?: unknown }>(req)
    if (!Array.isArray(workDays) || !workDays.length || !workDays.every((d) => Number.isInteger(d) && d >= 1 && d <= 5))
      throw new HttpError(400, "Pick at least one working day (Monday to Friday — the clinic is closed at weekends).")
    if (typeof start !== "string" || typeof end !== "string" || !TIME.test(start) || !TIME.test(end))
      throw new HttpError(400, "Times must be on the hour or half hour, like 10:00 or 10:30.")
    if (start < "07:00" || end > "21:00") throw new HttpError(400, "Hours must be between 07:00 and 21:00.")
    if (end <= start) throw new HttpError(400, "The end time must be after the start time.")
    const days = [...new Set(workDays as number[])].sort()
    const outside = await saveHours({ id: user.doctorId!, workDays: days, start, end })
    return Response.json({ ok: true, outside })
  })
}
