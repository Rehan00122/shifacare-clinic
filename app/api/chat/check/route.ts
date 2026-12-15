import { toIntent } from "@/lib/ai"
import { requireRole } from "@/lib/auth"
import { replyWithoutSchedule, replyWithSchedule } from "@/lib/chat"
import { readJson, route } from "@/lib/http"

/** Step 2 of a message: check the real schedule for the intent from /parse. Trusts nothing from the browser. */
export function POST(req: Request) {
  return route(async () => {
    const user = await requireRole("patient")
    const intent = toIntent((await readJson<{ intent?: unknown }>(req)).intent)
    if (["book", "reschedule", "cancel", "availability"].includes(intent.action)) await replyWithSchedule(user, intent)
    else await replyWithoutSchedule(user, intent)
    return Response.json({ ok: true })
  })
}
