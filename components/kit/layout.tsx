import type { ReactNode } from "react"
import { cn } from "cn"
import { CircleAlertIcon, type LucideIcon } from "lucide-react"
import { Card } from "@/components/ui/card"

export function PageContainer({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main className={cn("mx-auto flex w-full max-w-6xl min-w-0 flex-1 flex-col gap-6 p-4 md:p-6", className)}>
      {children}
    </main>
  )
}

export function PageHeader({ title, desc, actions }: { title: string; desc?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {desc && <p className="mt-1 text-sm text-muted-foreground">{desc}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function SectionCard({
  title,
  subtitle,
  icon: Icon,
  actions,
  footer,
  children,
  className,
}: {
  title: string
  subtitle?: string
  icon?: LucideIcon
  actions?: ReactNode
  footer?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <Card className={cn("gap-0 py-0", className)}>
      <div className="flex items-center gap-3 border-b px-4 py-3">
        {Icon && (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary">
            <Icon className="size-4" aria-hidden />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold">{title}</h2>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {actions}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
      {footer && <div className="border-t bg-muted/50 px-4 py-3">{footer}</div>}
    </Card>
  )
}

/** Navy banner that matches the login hero. */
export function PageHero({ eyebrow, title, desc, children }: { eyebrow?: string; title: string; desc?: string; children?: ReactNode }) {
  return (
    <section className="login-brand-panel relative shrink-0 overflow-hidden rounded-2xl p-5 text-brand-foreground shadow-lg shadow-brand/10 md:p-6">
      <div aria-hidden className="hero-grid pointer-events-none absolute inset-0" />
      <div aria-hidden className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full border border-dashed border-brand-foreground/15" />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <p className="text-[11px] font-semibold tracking-[0.18em] text-hero-accent uppercase">{eyebrow}</p>}
          <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
          {desc && <p className="mt-1 hidden max-w-xl text-sm text-brand-muted sm:block">{desc}</p>}
        </div>
        {children && <div className="flex w-full gap-2 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">{children}</div>}
      </div>
    </section>
  )
}

export function HeroStat({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl bg-brand-foreground/[0.08] px-3 py-2.5 ring-1 ring-brand-foreground/15 backdrop-blur sm:min-w-28">
      <span className="hidden size-8 shrink-0 items-center justify-center rounded-lg bg-brand-foreground/10 sm:flex">
        <Icon className="size-4 text-hero-accent" aria-hidden />
      </span>
      <div className="min-w-0 leading-tight">
        <p className="text-sm font-bold tabular-nums sm:truncate sm:text-lg">{value}</p>
        <p className="truncate text-[11px] text-brand-muted sm:text-xs">{label}</p>
      </div>
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="text-sm font-medium">{title}</p>
      {description && <p className="max-w-xs text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  )
}

export function FormAlert({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg bg-error/10 p-3 text-sm text-error">
      <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  )
}

/** "Eyebrow" pill: selected/informational, not clickable. */
export function EyebrowPill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-4xl bg-primary-subtle px-2.5 py-1 text-xs font-medium text-primary tabular-nums">
      <span className="size-1.5 rounded-full bg-primary" aria-hidden />
      {children}
    </span>
  )
}
