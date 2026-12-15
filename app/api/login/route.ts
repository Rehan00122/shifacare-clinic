import { homeFor, startSession, verifyLogin } from "@/lib/auth"
import { HttpError, readJson, route } from "@/lib/http"

export function POST(req: Request) {
  return route(async () => {
    const { email, password } = await readJson<{ email?: unknown; password?: unknown }>(req)
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      throw new HttpError(400, "Enter your email and password.")
    }
    const user = await verifyLogin(email, password)
    if (!user) throw new HttpError(401, "Wrong email or password.")
    await startSession(user.id)
    return Response.json({ redirect: homeFor(user.role) })
  })
}
