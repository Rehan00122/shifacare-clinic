import { redirect } from "next/navigation"
import { CalendarCheckIcon, MessageSquareTextIcon, ShieldCheckIcon, ShieldIcon } from "lucide-react"
import { LoginForm } from "@/components/login-form"
import { BrandMark } from "@/components/kit/top-bar"
import { EyebrowPill } from "@/components/kit/layout"
import { getUser, homeFor } from "@/lib/auth"
import { CLINIC_DATE_LABEL } from "@/lib/clinic"

const FEATURES = [
  { icon: MessageSquareTextIcon, title: "Plain-language booking", text: "Ask in English or Roman Urdu — “parson busy hoon, Friday kar do”." },
  { icon: CalendarCheckIcon, title: "Real schedules", text: "Every request is checked live against each doctor’s hours." },
  { icon: ShieldCheckIcon, title: "You stay in control", text: "Nothing changes until you press Confirm." },
]

export default async function LoginPage() {
  const user = await getUser()
  if (user) redirect(homeFor(user.role))

  return (
    <div className="login-page-background grid min-h-dvh md:grid-cols-[2fr_3fr] lg:grid-cols-[42fr_58fr]">
      <section className="login-brand-panel relative hidden flex-col justify-between overflow-hidden p-10 text-brand-foreground md:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--brand-foreground)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent_70%)] [background-size:22px_22px] opacity-[.14]"
        />
        <div className="relative flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-brand-foreground/10 ring-1 ring-brand-foreground/15">
            <BrandMark />
          </span>
          <div className="leading-tight">
            <p className="font-semibold">ShifaCare</p>
            <p className="text-sm text-brand-muted">Family Clinic, Islamabad</p>
          </div>
        </div>
        <div className="relative flex max-w-md flex-col gap-6">
          <h2 className="text-3xl font-bold tracking-tight lg:text-4xl">Book your visit by just asking.</h2>
          <p className="text-brand-muted">
            Tell the assistant what you need. It checks the real schedule, shows you the options and waits for your confirmation.
          </p>
          <ul className="hidden flex-col gap-4 lg:flex">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-foreground/10 ring-1 ring-brand-foreground/15">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-medium">{title}</span>
                  <span className="text-sm text-brand-muted">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-sm text-brand-muted">
          <ShieldIcon className="size-4" aria-hidden />
          Your appointments are visible only to you and reception.
        </p>
      </section>

      <main className="flex flex-col">
        <div className="flex items-center gap-2 border-b bg-primary px-4 py-3 text-primary-foreground md:hidden">
          <BrandMark />
          <span className="font-semibold">ShifaCare Family Clinic</span>
        </div>
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex w-full max-w-sm flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <EyebrowPill>Sign in</EyebrowPill>
              <EyebrowPill>Clinic date: {CLINIC_DATE_LABEL}</EyebrowPill>
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Welcome back</h1>
              <p className="mt-1 text-sm text-muted-foreground">Sign in to book, move or cancel your appointments.</p>
            </div>
            <LoginForm />
          </div>
        </div>
      </main>
    </div>
  )
}
