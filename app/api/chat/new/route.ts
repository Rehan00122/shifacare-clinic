import { requireRole } from "@/lib/auth"
import { startNewChat } from "@/lib/chat"
import { route } from "@/lib/http"

/** "New chat": old chats stay saved; any open confirm card is closed. */
export function POST() {
  return route(async () => {
    const user = await requireRole("patient")
    return Response.json({ conversationId: await startNewChat(user.id) })
  })
}
