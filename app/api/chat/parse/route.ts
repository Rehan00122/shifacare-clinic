import { parseIntent } from "@/lib/ai"
import { requireRole } from "@/lib/auth"
import { myAppointments, pendingProposalId } from "@/lib/booking"
import {
  cancelAndReply, confirmAndReply, EMERGENCY_REPLY, isEmergency, isNo, isYes, loadingTextFor, looksLikePhone, recentForAI,
  replyWithoutSchedule, saveMessage, savePhoneAndReply,
} from "@/lib/chat"
import { HttpError, readJson, route } from "@/lib/http"
import type { ParseResult } from "@/lib/types"

const SCHEDULE_ACTIONS = new Set(["book", "reschedule", "cancel", "availability"])
const AI_DOWN = "Sorry, the assistant is unavailable right now. Please try again in a moment — nothing was changed."

/** Step 1 of a message: save it, handle yes/no/emergency without AI, else ask the AI what the patient wants. */
export function POST(req: Request) {
  return route(async () => {
    const user = await requireRole("patient")
    const { message } = await readJson<{ message?: unknown }>(req)
    const text = typeof message === "string" ? message.trim() : ""
    if (!text) throw new HttpError(400, "Type a message first.")
    if (text.length > 500) throw new HttpError(400, "Please keep messages under 500 characters.")

    await saveMessage(user.id, "user", text)
    const done = (): Response => Response.json({ done: true } satisfies ParseResult)

    const pending = await pendingProposalId(user.id)
    if (pending && isYes(text)) return (await confirmAndReply(user, pending), done())
    if (pending && isNo(text)) return (await cancelAndReply(user, pending), done())
    if (looksLikePhone(text)) return (await savePhoneAndReply(user, text), done())
    if (isEmergency(text)) return (await saveMessage(user.id, "assistant", EMERGENCY_REPLY, { kind: "emergency" }), done())

    const appts = await myAppointments(user.id)
    let intent
    try {
      intent = await parseIntent(await recentForAI(user.id), appts.filter((a) => a.status === "BOOKED"))
    } catch (e) {
      console.error("AI call failed:", e)
      await saveMessage(user.id, "assistant", AI_DOWN, { kind: "error" })
      return done()
    }

    if (SCHEDULE_ACTIONS.has(intent.action)) {
      return Response.json({ done: false, intent, loadingText: loadingTextFor(intent, appts) } satisfies ParseResult)
    }
    await replyWithoutSchedule(user, intent)
    return done()
  })
}
