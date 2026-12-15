import { requireRole } from "@/lib/auth"
import { cancelAndReply } from "@/lib/chat"
import { HttpError, readJson, route } from "@/lib/http"

/** The Cancel button on a confirm card: nothing changes. */
export function POST(req: Request) {
  return route(async () => {
    const user = await requireRole("patient")
    const { proposalId } = await readJson<{ proposalId?: unknown }>(req)
    if (!Number.isInteger(proposalId)) throw new HttpError(400, "Invalid request.")
    await cancelAndReply(user, proposalId as number)
    return Response.json({ ok: true })
  })
}
