import { requireRole } from "@/lib/auth"
import { route } from "@/lib/http"
import { seed } from "@/lib/seed"

export function POST() {
  return route(async () => {
    await requireRole("reception")
    await seed()
    return Response.json({ ok: true })
  })
}
