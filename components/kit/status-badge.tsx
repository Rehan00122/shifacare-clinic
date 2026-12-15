import { cn } from "cn"
import { Badge } from "@/components/ui/badge"

type Tone = "emerald" | "amber" | "blue" | "muted"

const toneClasses: Record<Tone, string> = {
  emerald: "bg-emerald-500/12 text-emerald-700",
  amber: "bg-amber-500/15 text-amber-800",
  blue: "bg-blue-500/12 text-blue-700",
  muted: "bg-muted text-muted-foreground",
}

// The one place status colours are decided. Extend this table; never colour a status inline.
const statusTone: Record<string, Tone> = {
  booked: "emerald",
  confirmed: "emerald",
  pending: "amber",
  rescheduled: "blue",
  cancelled: "muted",
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = statusTone[status.trim().toLowerCase()] ?? "muted"
  const label = status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()
  return (
    <Badge variant="secondary" className={cn(toneClasses[tone], className)}>
      {label}
    </Badge>
  )
}
