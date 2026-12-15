import { requireRole } from "@/lib/auth"
import { pickOfferedSlot, replyWithSchedule } from "@/lib/chat"
import { HttpError, readJson, route } from "@/lib/http"

/** A slot chip was clicked: only slots the server offered to this patient are accepted. */
export function POST(req: Request) {
  return route(async () => {
    const user = await requireRole("patient")
    const { messageId, start } = await readJson<{ messageId?: unknown; start?: unknown }>(req)
    if (!Number.isInteger(messageId) || typeof start !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(start)) {
      throw new HttpError(400, "Invalid slot.")
    }
    await replyWithSchedule(user, await pickOfferedSlot(user, messageId as number, start))
    return Response.json({ ok: true })
  })
}
