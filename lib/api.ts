// Browser-side fetch helper: JSON in/out, `{ error }` → thrown Error with that message, 401 → back to login.
export async function api<T = unknown>(path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, body === undefined ? { cache: "no-store" } : {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.")
  }
  const data = await res.json().catch(() => null)
  if (res.status === 401 && path !== "/api/login") {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- plain helper, no router; full reload is wanted
    window.location.href = "/login"
    throw new Error("Please log in again.")
  }
  if (!res.ok) throw new Error((data as { error?: string } | null)?.error ?? "Something went wrong. Please try again.")
  return data as T
}
