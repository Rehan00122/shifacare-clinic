import {
  BotIcon, CalendarCheckIcon, CheckIcon, HeartPulseIcon, LanguagesIcon, MessageSquareTextIcon, PlusIcon, ShieldCheckIcon,
  ShieldIcon, StethoscopeIcon,
} from "lucide-react"
import { BrandMark } from "@/components/kit/app-shell"

const TWINKLES = [
  [12, 30, 0], [22, 70, 1.1], [48, 18, 0.6], [64, 58, 2], [82, 34, 1.5], [90, 76, 0.3], [36, 86, 2.4], [70, 10, 1.8],
] as const

/** Animated brand panel for /login. Pure CSS (globals.css `hero-*`), recoloured by the active theme. */
export function LoginHero() {
  return (
    <section className="login-brand-panel relative hidden flex-col justify-between overflow-hidden p-10 text-brand-foreground md:flex">
      <div aria-hidden className="hero-grid pointer-events-none absolute inset-0" />
      {TWINKLES.map(([x, y, d], i) => (
        <PlusIcon
          key={i}
          aria-hidden
          className="hero-twinkle pointer-events-none absolute size-3"
          style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s`, color: "var(--hero-accent)" }}
        />
      ))}

      {/* Orbit rings */}
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-[26rem] opacity-60">
        <div className="hero-spin absolute inset-0 rounded-full border border-dashed border-brand-foreground/20">
          {[CalendarCheckIcon, StethoscopeIcon, LanguagesIcon, ShieldCheckIcon].map((Icon, i) => (
            <span
              key={i}
              className="absolute flex size-8 items-center justify-center rounded-full bg-brand-deep ring-1 ring-brand-foreground/20"
              style={{ left: `calc(50% + ${Math.cos((i * Math.PI) / 2) * 13}rem - 1rem)`, top: `calc(50% + ${Math.sin((i * Math.PI) / 2) * 13}rem - 1rem)` }}
            >
              <Icon className="size-4" style={{ color: "var(--hero-accent)" }} />
            </span>
          ))}
        </div>
        <div className="hero-spin-rev absolute inset-16 rounded-full border border-brand-foreground/10" />
      </div>

      <div className="hero-in relative flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-brand-foreground/10 ring-1 ring-brand-foreground/15 backdrop-blur">
          <BrandMark />
        </span>
        <div className="leading-tight">
          <p className="font-semibold">ShifaCare</p>
          <p className="text-xs tracking-[0.18em] uppercase" style={{ color: "var(--hero-accent)" }}>
            AI Booking Assistant
          </p>
        </div>
      </div>

      <div className="relative flex flex-col gap-8">
        <div className="hero-in flex max-w-md flex-col gap-3" style={{ animationDelay: ".1s" }}>
          <h2 className="text-4xl leading-tight font-bold tracking-tight lg:text-5xl">
            Book your visit
            <br />
            <span style={{ color: "var(--hero-accent)" }}>by just asking.</span>
          </h2>
          <p className="text-brand-muted">English or Roman Urdu. Real schedules. Nothing changes until you confirm.</p>
        </div>

        {/* Live chat demo + floating cards */}
        <div className="relative hidden h-72 max-w-md lg:block" aria-hidden>
          <div className="absolute inset-x-0 top-0 flex flex-col gap-2.5 rounded-2xl bg-brand-foreground/[0.07] p-4 ring-1 ring-brand-foreground/15 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs text-brand-muted">
              <BotIcon className="size-3.5" style={{ color: "var(--hero-accent)" }} />
              Assistant · live demo
            </div>
            <div className="hero-step1 ml-auto max-w-[80%] rounded-2xl rounded-br-sm bg-brand-foreground px-3 py-2 text-sm text-brand-deep">
              parson busy hoon, Friday kar do
            </div>
            <div className="hero-step2 flex w-14 gap-1 rounded-2xl rounded-bl-sm bg-brand-foreground/15 px-3 py-2.5">
              {[0, 0.15, 0.3].map((d) => (
                <span key={d} className="hero-dot size-1.5 rounded-full bg-brand-foreground" style={{ animationDelay: `${d}s` }} />
              ))}
            </div>
            <div className="hero-step3 max-w-[90%] rounded-2xl rounded-bl-sm bg-brand-foreground/15 px-3 py-2 text-sm">
              Friday 18 December at 11:00 is free with Dr. Nadia. Move it from Thursday?
              <div className="mt-2 flex gap-1.5">
                <span className="hero-press rounded-full px-2.5 py-1 text-xs font-semibold text-brand-deep" style={{ background: "var(--hero-accent)" }}>
                  Confirm
                </span>
                <span className="rounded-full px-2.5 py-1 text-xs ring-1 ring-brand-foreground/30">Cancel</span>
              </div>
            </div>
            <div className="hero-step4 flex max-w-[90%] items-center gap-1.5 rounded-2xl rounded-bl-sm bg-emerald-400/20 px-3 py-2 text-sm text-emerald-100">
              <CheckIcon className="size-4" /> Done! Moved to Friday 18 December 2026 at 11:00.
            </div>
          </div>

          <div className="hero-float absolute -right-6 -bottom-2 flex items-center gap-2 rounded-xl bg-brand-foreground px-3 py-2 text-brand-deep shadow-xl">
            <HeartPulseIcon className="hero-beat size-5 text-rose-500" />
            <div className="leading-tight">
              <p className="text-sm font-bold">72 bpm</p>
              <svg viewBox="0 0 60 14" className="h-3 w-14" fill="none">
                <path className="hero-ecg" d="M0 7h14l3-5 4 10 3-8 2 3h34" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </div>
          </div>
          <div className="hero-step5 absolute -bottom-2 left-0 flex items-center gap-2 rounded-xl bg-brand-foreground/10 px-3 py-2 text-xs ring-1 ring-brand-foreground/20 backdrop-blur">
            <ShieldCheckIcon className="size-4" style={{ color: "var(--hero-accent)" }} />
            No double bookings — checked by the clinic system
          </div>
        </div>

        <ul className="hero-in flex flex-wrap gap-2 lg:hidden" style={{ animationDelay: ".2s" }}>
          {[
            [MessageSquareTextIcon, "Plain-language booking"],
            [CalendarCheckIcon, "Real schedules"],
            [ShieldCheckIcon, "Confirm first"],
          ].map(([Icon, text]) => {
            const I = Icon as typeof ShieldIcon
            return (
              <li key={text as string} className="flex items-center gap-1.5 rounded-full bg-brand-foreground/10 px-3 py-1.5 text-xs ring-1 ring-brand-foreground/15">
                <I className="size-3.5" style={{ color: "var(--hero-accent)" }} />
                {text as string}
              </li>
            )
          })}
        </ul>
      </div>

      <p className="relative flex items-center gap-2 text-sm text-brand-muted">
        <ShieldIcon className="size-4" aria-hidden />
        Your appointments are visible only to you and reception.
      </p>
    </section>
  )
}
