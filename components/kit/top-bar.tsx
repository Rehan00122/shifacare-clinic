import { CalendarDaysIcon, LogOutIcon, StethoscopeIcon } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { CLINIC_DATE_LABEL } from "@/lib/clinic"

export function BrandMark() {
  return (
    <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-primary to-brand text-primary-foreground ring-1 ring-white/20">
      <StethoscopeIcon className="size-4" aria-hidden />
    </span>
  )
}

const initials = (name: string) =>
  name
    .replace(/^Dr\.\s*/, "")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

export function TopBar({ user }: { user?: { name: string; role: string } }) {
  return (
    <header className="login-brand-panel sticky top-0 z-40 text-brand-foreground shadow-md shadow-brand/20">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 md:px-6">
        <BrandMark />
        <div className="hidden leading-tight sm:block">
          <p className="text-sm font-semibold">ShifaCare</p>
          <p className="text-[10px] tracking-[0.16em] text-hero-accent uppercase">AI Booking Assistant</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-foreground/10 px-2.5 py-1 text-xs font-medium tabular-nums ring-1 ring-brand-foreground/15">
          <CalendarDaysIcon className="size-3.5 text-hero-accent" aria-hidden />
          <span className="hidden sm:inline">Clinic date:</span> {CLINIC_DATE_LABEL}
        </span>
        {user && (
          <div className="ml-auto flex items-center gap-2">
            <Avatar className="size-8 ring-2 ring-hero-accent/40">
              <AvatarFallback className="bg-brand-foreground/15 text-xs font-semibold text-brand-foreground">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden leading-tight md:block">
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-xs text-brand-muted capitalize">{user.role}</p>
            </div>
            <form action="/api/logout" method="post">
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                aria-label="Log out"
                className="text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground"
              >
                <LogOutIcon data-icon="inline-start" aria-hidden />
                <span className="hidden sm:inline">Log out</span>
              </Button>
            </form>
          </div>
        )}
      </div>
    </header>
  )
}
