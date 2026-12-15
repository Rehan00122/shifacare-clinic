import { requireRole } from "@/lib/auth"
import { confirmAndReply } from "@/lib/chat"
import { HttpError, readJson, route } from "@/lib/http"

/** The Confirm button. The only path (besides a typed "yes") that changes an appointment. */
export function POST(req: Request) {
  return route(async () => {
    const user = await requireRole("patient")
    const { proposalId } = await readJson<{ proposalId?: unknown }>(req)
    if (!Number.isInteger(proposalId)) throw new HttpError(400, "Invalid request.")
    await confirmAndReply(user, proposalId as number)
    return Response.json({ ok: true })
  })
}
