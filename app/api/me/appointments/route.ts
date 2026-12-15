import { requireRole } from "@/lib/auth"
import { myAppointments } from "@/lib/booking"
import { route } from "@/lib/http"

export function GET() {
  return route(async () => {
    const user = await requireRole("patient")
    return Response.json(await myAppointments(user.id))
  })
}
