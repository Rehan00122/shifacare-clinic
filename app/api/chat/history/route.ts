import type { NextRequest } from "next/server"
import { requireRole } from "@/lib/auth"
import { chatHistory } from "@/lib/chat"
import { HttpError, route } from "@/lib/http"

/** ?conversation=ID shows a past chat (only this patient's — the query filters by patient). Default: current chat. */
export function GET(req: NextRequest) {
  return route(async () => {
    const user = await requireRole("patient")
    const param = req.nextUrl.searchParams.get("conversation")
    if (param && !/^\d+$/.test(param)) throw new HttpError(400, "Invalid chat.")
    return Response.json(await chatHistory(user.id, param ? Number(param) : undefined))
  })
}
