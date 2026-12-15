import { randomBytes } from "node:crypto"
import bcrypt from "bcryptjs"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { sql } from "@/lib/db"
import { HttpError } from "@/lib/http"
import type { Role, SessionUser } from "@/lib/types"

const COOKIE = "shifacare_session"

export const homeFor = (role: Role) => ({ patient: "/patient", reception: "/reception", doctor: "/doctor" })[role]

/** Checks email + password; returns the user or null. */
export async function verifyLogin(email: string, password: string): Promise<SessionUser | null> {
  const [row] = await sql<(SessionUser & { passwordHash: string })[]>`
    select id, email, name, role, doctor_id as "doctorId", phone, password_hash as "passwordHash"
    from users where email = ${email.trim().toLowerCase()}`
  if (!row || !(await bcrypt.compare(password, row.passwordHash))) return null
  return { id: row.id, email: row.email, name: row.name, role: row.role, doctorId: row.doctorId, phone: row.phone }
}

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("hex")
  await sql`insert into sessions (token, user_id) values (${token}, ${userId})`
  ;(await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  })
}

export async function endSession() {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  if (token) await sql`delete from sessions where token = ${token}`
  jar.delete(COOKIE)
}

/** The logged-in user from the session cookie, or null. The ONLY source of identity. */
export async function getUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null
  const [user] = await sql<SessionUser[]>`
    select u.id, u.email, u.name, u.role, u.doctor_id as "doctorId", u.phone
    from sessions s join users u on u.id = s.user_id where s.token = ${token}`
  return user ?? null
}

/** For API routes: the user, or HttpError 401/403. */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await getUser()
  if (!user) throw new HttpError(401, "Please log in again.")
  if (!roles.includes(user.role)) throw new HttpError(403, "You don't have access to this.")
  return user
}

/** For pages: the user, or a redirect to /login (or to their own home if the role doesn't match). */
export async function requirePage(role: Role): Promise<SessionUser> {
  const user = await getUser()
  if (!user) redirect("/login")
  if (user.role !== role) redirect(homeFor(user.role))
  return user
}
