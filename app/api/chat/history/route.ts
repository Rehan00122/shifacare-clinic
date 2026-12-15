import { requireRole } from "@/lib/auth"
import { chatHistory } from "@/lib/chat"
import { route } from "@/lib/http"

export function GET() {
  return route(async () => {
    const user = await requireRole("patient")
    return Response.json(await chatHistory(user.id))
  })
}
