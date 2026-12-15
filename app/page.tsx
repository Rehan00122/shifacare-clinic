import { redirect } from "next/navigation"

// shortcut: always sends to /login; once lib/auth.ts exists, redirect by role (PROJECT.md §4).
export default function Home() {
  redirect("/login")
}
