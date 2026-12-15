import { requireRole } from "@/lib/auth"
import { openChat } from "@/lib/chat"
import { HttpError, route } from "@/lib/http"

/** Continue a saved chat (must be this patient's). */
export function POST(req: Request) {
  return route(async () => {
    const user = await requireRole("patient")
    const { conversationId } = (await req.json().catch(() => ({}))) as { conversationId?: unknown }
    if (!Number.isInteger(conversationId)) throw new HttpError(400, "Invalid chat.")
    return Response.json({ conversationId: await openChat(user.id, conversationId as number) })
  })
}
