"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { BotIcon, CalendarDaysIcon, LayoutDashboardIcon, LogOutIcon, StethoscopeIcon, type LucideIcon } from "lucide-react"
import { cn } from "cn"
import { formatPhone } from "@/lib/clinic"
import type { Role } from "@/lib/types"

export function BrandMark() {
  return (
    <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-primary to-brand text-primary-foreground ring-1 ring-white/20">
      <StethoscopeIcon className="size-4" aria-hidden />
    </span>
  )
}

const NAV: Record<Role, { href: string; label: string; icon: LucideIcon }[]> = {
  patient: [
    { href: "/patient", label: "Dashboard", icon: LayoutDashboardIcon },
    { href: "/patient/appointments", label: "Appointments", icon: CalendarDaysIcon },
    { href: "/patient/chat", label: "Assistant", icon: BotIcon },
  ],
  reception: [{ href: "/reception", label: "All appointments", icon: CalendarDaysIcon }],
  doctor: [{ href: "/doctor", label: "My schedule", icon: CalendarDaysIcon }],
}

const initials = (name: string) =>
  name
    .replace(/^Dr\.\s*/, "")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

function UserAvatar({ name }: { name: string }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-foreground/15 text-xs font-semibold ring-2 ring-hero-accent/40">
      {initials(name)}
    </span>
  )
}

// Plain form post: /api/logout clears the cookie and redirects to /login.
function LogoutButton({ compact }: { compact?: boolean }) {
  return (
    <form action="/api/logout" method="post">
      <button
        type="submit"
        aria-label="Log out"
        className={cn(
          "flex items-center gap-2 rounded-lg text-sm text-brand-muted transition-colors hover:bg-brand-foreground/10 hover:text-brand-foreground focus-visible:ring-3 focus-visible:ring-hero-accent/50 focus-visible:outline-none",
          compact ? "size-9 justify-center" : "w-full px-3 py-2",
        )}
      >
        <LogOutIcon className="size-4" aria-hidden />
        {!compact && "Log out"}
      </button>
    </form>
  )
}

/** Sidebar on md+, top bar + bottom tabs on phones. Profile and logout live here. */
export function AppShell({
  user,
  clinicDate,
  children,
}: {
  user: { name: string; role: Role; phone?: string | null }
  clinicDate: string
  children: ReactNode
}) {
  const pathname = usePathname()
  const nav = NAV[user.role]
  const isActive = (href: string) => (href === "/patient" ? pathname === href : pathname.startsWith(href))

  return (
    <div className="min-h-dvh md:pl-64">
      <aside className="login-brand-panel fixed inset-y-0 left-0 z-40 hidden w-64 flex-col overflow-hidden text-brand-foreground md:flex">
        <div aria-hidden className="hero-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative flex items-center gap-2.5 px-5 pt-5">
          <BrandMark />
          <div className="leading-tight">
            <p className="text-sm font-semibold">ShifaCare</p>
            <p className="text-[10px] tracking-[0.16em] text-hero-accent uppercase">AI Booking Assistant</p>
          </div>
        </div>
        <p className="relative mx-5 mt-4 inline-flex items-center gap-1.5 rounded-lg bg-brand-foreground/[0.07] px-3 py-2 text-xs tabular-nums ring-1 ring-brand-foreground/10">
          <CalendarDaysIcon className="size-3.5 text-hero-accent" aria-hidden />
          <span className="text-brand-muted">Clinic date</span>
          <span className="ml-auto font-medium">{clinicDate}</span>
        </p>

        <nav aria-label="Main" className="relative mt-6 flex flex-1 flex-col gap-1 px-3">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-brand-muted transition-colors hover:bg-brand-foreground/10 hover:text-brand-foreground focus-visible:ring-3 focus-visible:ring-hero-accent/50 focus-visible:outline-none",
                isActive(href) && "bg-brand-foreground/[0.12] text-brand-foreground shadow-sm ring-1 ring-brand-foreground/15",
              )}
            >
              <Icon className={cn("size-4", isActive(href) && "text-hero-accent")} aria-hidden />
              {label}
            </Link>
          ))}
        </nav>

        <div className="relative m-3 flex flex-col gap-1 rounded-xl bg-brand-foreground/[0.07] p-2 ring-1 ring-brand-foreground/10">
          <div className="flex items-center gap-3 px-1 py-1">
            <UserAvatar name={user.name} />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="text-xs text-brand-muted capitalize">{user.role}</p>
              {user.phone && <p className="text-xs tabular-nums text-brand-muted">{formatPhone(user.phone)}</p>}
            </div>
          </div>
          <LogoutButton />
        </div>
      </aside>

      <header className="login-brand-panel sticky top-0 z-40 flex h-14 items-center gap-2.5 px-4 text-brand-foreground shadow-md shadow-brand/20 md:hidden">
        <BrandMark />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-foreground/10 px-2.5 py-1 text-xs font-medium tabular-nums ring-1 ring-brand-foreground/15">
          <CalendarDaysIcon className="size-3.5 text-hero-accent" aria-hidden />
          {clinicDate}
        </span>
        <div className="ml-auto flex items-center gap-1">
          <UserAvatar name={user.name} />
          <LogoutButton compact />
        </div>
      </header>

      <div className={cn("flex min-h-[calc(100dvh-3.5rem)] flex-col md:min-h-dvh", nav.length > 1 && "pb-16 md:pb-0")}>
        {children}
      </div>

      {nav.length > 1 && (
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-40 grid h-16 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
          style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}
        >
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground",
                isActive(href) && "text-primary",
              )}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  )
}
