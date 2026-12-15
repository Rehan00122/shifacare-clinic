import { LogOutIcon, StethoscopeIcon } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { EyebrowPill } from "@/components/kit/layout"
import { CLINIC_DATE_LABEL } from "@/lib/clinic"

export function BrandMark() {
  return (
    <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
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
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 md:px-6">
        <BrandMark />
        <span className="hidden text-sm font-semibold sm:inline">ShifaCare Family Clinic</span>
        <EyebrowPill>Clinic date: {CLINIC_DATE_LABEL}</EyebrowPill>
        {user && (
          <div className="ml-auto flex items-center gap-2">
            <Avatar className="size-8">
              <AvatarFallback className="bg-primary-subtle text-xs font-semibold text-primary">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden leading-tight md:block">
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-xs capitalize text-muted-foreground">{user.role}</p>
            </div>
            <form action="/api/logout" method="post">
              <Button type="submit" variant="ghost" size="sm" aria-label="Log out">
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
