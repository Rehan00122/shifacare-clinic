"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { EyeIcon, EyeOffIcon, Loader2Icon, LockIcon, MailIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { FormAlert } from "@/components/kit/layout"
import { api } from "@/lib/api"

const DEMO_ACCOUNTS = [
  { email: "bilal@shifacare.example", name: "Bilal Hassan", role: "Patient" },
  { email: "usama@shifacare.example", name: "Usama Tariq", role: "Patient" },
  { email: "rabia@shifacare.example", name: "Rabia Anwar", role: "Patient" },
  { email: "hira@shifacare.example", name: "Hira Siddiqui", role: "Patient" },
  { email: "reception@shifacare.example", name: "Reception", role: "Admin" },
  { email: "nadia@shifacare.example", name: "Dr. Nadia Rehman", role: "Doctor" },
  { email: "kashif@shifacare.example", name: "Dr. Kashif Mir", role: "Doctor" },
  { email: "amna@shifacare.example", name: "Dr. Amna Farooq", role: "Doctor" },
]

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { redirect } = await api<{ redirect: string }>("/api/login", { email, password })
      router.replace(redirect)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <FormAlert message={error} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <MailIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              id="email"
              type="email"
              autoComplete="username"
              placeholder="you@shifacare.example"
              className="h-10 pl-9"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <LockIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              id="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              className="h-10 pr-10 pl-9"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-1/2 right-1.5 -translate-y-1/2"
              aria-label={show ? "Hide password" : "Show password"}
              onClick={() => setShow((s) => !s)}
            >
              {show ? <EyeOffIcon aria-hidden /> : <EyeIcon aria-hidden />}
            </Button>
          </div>
        </div>
        <Button type="submit" className="h-10 w-full" disabled={busy}>
          {busy && <Loader2Icon className="animate-spin" data-icon="inline-start" aria-hidden />}
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
        <p className="px-1 pb-2 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
          Demo accounts · <span className="normal-case">password Demo123!</span>
        </p>
        <ul className="flex flex-col">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.email}>
              <button
                type="button"
                onClick={() => {
                  setEmail(a.email)
                  setPassword("Demo123!")
                  setError(null)
                }}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className="min-w-0">
                  <span className="font-medium">{a.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{a.email}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{a.role}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
