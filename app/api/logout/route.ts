import { endSession } from "@/lib/auth"

// Called by the TopBar's plain <form method="post">, so answer with a redirect, not JSON.
export async function POST(req: Request) {
  await endSession()
  return Response.redirect(new URL("/login", req.url), 303)
}
