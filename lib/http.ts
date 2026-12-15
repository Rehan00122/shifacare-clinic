import { loadHours } from "@/lib/schedule"

/** Thrown inside route handlers; `route()` turns it into `{ error }` JSON with this status. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

/** Wraps a route handler: HttpError → its status; anything else → logged + friendly 500.
 *  Loads the doctors' current working hours first, so every check uses what the doctors last saved. */
export async function route(fn: () => Promise<Response>): Promise<Response> {
  try {
    await loadHours()
    return await fn()
  } catch (e) {
    if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status })
    console.error(e)
    return Response.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 })
  }
}

/** Parses a JSON body, or 400. */
export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T
  } catch {
    throw new HttpError(400, "Invalid request body.")
  }
}
