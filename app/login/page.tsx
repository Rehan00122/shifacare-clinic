import { redirect } from "next/navigation"
import { LoginForm } from "@/components/login-form"
import { LoginHero } from "@/components/login-hero"
import { BrandMark } from "@/components/kit/app-shell"
import { EyebrowPill } from "@/components/kit/layout"
import { getUser, homeFor } from "@/lib/auth"
import { CLINIC_DATE_LABEL } from "@/lib/clinic"

export default async function LoginPage() {
  const user = await getUser()
  if (user) redirect(homeFor(user.role))

  return (
    <div className="login-page-background grid min-h-dvh md:grid-cols-[2fr_3fr] lg:grid-cols-[42fr_58fr]">
      <LoginHero />

      <main className="flex flex-col">
        <div className="login-brand-panel relative overflow-hidden px-5 pt-5 pb-6 text-brand-foreground md:hidden">
          <div aria-hidden className="hero-grid pointer-events-none absolute inset-0" />
          <div className="relative flex items-center gap-2">
            <BrandMark />
            <div className="leading-tight">
              <p className="text-sm font-semibold">ShifaCare</p>
              <p className="text-[10px] tracking-[0.16em] text-hero-accent uppercase">AI Booking Assistant</p>
            </div>
          </div>
          <p className="relative mt-4 text-2xl leading-tight font-bold">
            Book your visit <span className="text-hero-accent">by just asking.</span>
          </p>
        </div>
        <div className="flex flex-1 items-start justify-center p-6 md:items-center">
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
