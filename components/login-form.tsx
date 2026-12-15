"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronRightIcon, EyeIcon, EyeOffIcon, Loader2Icon, LockIcon, MailIcon, UsersRoundIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { FormAlert } from "@/components/kit/layout"
import { api } from "@/lib/api"

const DEMO_PASSWORD = "Demo123!"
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

  const [demoOpen, setDemoOpen] = useState(false)

  async function signIn(loginEmail: string, loginPassword: string) {
    setBusy(true)
    setError(null)
    try {
      const { redirect } = await api<{ redirect: string }>("/api/login", { email: loginEmail, password: loginPassword })
      router.replace(redirect)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    signIn(email, password)
  }

  /** Demo pick: fill the form (so it's visible what happened) and sign in. */
  function pickDemo(demoEmail: string) {
    setEmail(demoEmail)
    setPassword(DEMO_PASSWORD)
    setDemoOpen(false)
    signIn(demoEmail, DEMO_PASSWORD)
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

      <Dialog open={demoOpen} onOpenChange={setDemoOpen}>
        <DialogTrigger
          render={
            <Button variant="outline" className="h-10 w-full border-primary/30 text-primary hover:bg-primary-subtle" disabled={busy} />
          }
        >
          <UsersRoundIcon data-icon="inline-start" aria-hidden />
          Try a demo account
        </DialogTrigger>
        <DialogContent className="gap-3 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Demo accounts</DialogTitle>
            <DialogDescription>
              Pick one to sign in. All use the password <span className="font-medium text-foreground">{DEMO_PASSWORD}</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="-mx-1 flex max-h-[60dvh] flex-col gap-3 overflow-y-auto px-1">
            {(["Patient", "Admin", "Doctor"] as const).map((role) => (
              <div key={role}>
                <p className="px-1 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  {role === "Admin" ? "Reception" : `${role}s`}
                </p>
                <ul className="flex flex-col gap-1">
                  {DEMO_ACCOUNTS.filter((a) => a.role === role).map((a) => (
                    <li key={a.email}>
                      <button
                        type="button"
                        onClick={() => pickDemo(a.email)}
                        className="group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm ring-1 ring-foreground/8 transition-colors hover:bg-primary-subtle hover:ring-primary/30 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-brand text-xs font-semibold text-primary-foreground">
                          {a.name.replace(/^Dr\.\s*/, "").split(" ").map((p) => p[0]).join("").slice(0, 2)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">{a.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">{a.email}</span>
                        </span>
                        <ChevronRightIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
