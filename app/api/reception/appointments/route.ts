import type { NextRequest } from "next/server"
import { requireRole } from "@/lib/auth"
import { allAppointments } from "@/lib/booking"
import { isDate } from "@/lib/clinic"
import { HttpError, route } from "@/lib/http"

// Reception sees everything (optionally filtered); a doctor only ever sees their own list.
export function GET(req: NextRequest) {
  return route(async () => {
    const user = await requireRole("reception", "doctor")
    const params = req.nextUrl.searchParams
    const date = params.get("date") || null
    const doctorParam = params.get("doctorId") || null
    if (date && !isDate(date)) throw new HttpError(400, "Invalid date filter.")
    if (doctorParam && !/^\d+$/.test(doctorParam)) throw new HttpError(400, "Invalid doctor filter.")

    const doctorId = user.role === "doctor" ? user.doctorId : doctorParam ? Number(doctorParam) : null
    return Response.json(await allAppointments({ doctorId, date }))
  })
}
