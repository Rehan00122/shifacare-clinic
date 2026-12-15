import { requireRole } from "@/lib/auth"
import { listConversations } from "@/lib/chat"
import { route } from "@/lib/http"

export function GET() {
  return route(async () => {
    const user = await requireRole("patient")
    return Response.json(await listConversations(user.id))
  })
}
