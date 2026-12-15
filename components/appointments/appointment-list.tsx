"use client"

import { CalendarDaysIcon, Clock3Icon } from "lucide-react"
import { cn } from "cn"
import { EmptyState } from "@/components/kit/layout"
import { StatusBadge } from "@/components/kit/status-badge"
import { Skeleton } from "@/components/ui/skeleton"
import { formatFull, formatShort } from "@/lib/clinic"
import type { Appointment } from "@/lib/types"

export function AppointmentList({
  appointments,
  highlight,
  empty = "Ask the assistant to book one.",
}: {
  appointments: Appointment[] | null
  highlight?: Set<number>
  empty?: string
}) {
  if (!appointments) {
    return (
      <div className="flex flex-col gap-3 p-4">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    )
  }
  if (!appointments.length) {
    return <EmptyState icon={CalendarDaysIcon} title="No appointments yet" description={empty} />
  }
  return (
    <ul className="flex flex-col gap-2 p-3">
      {appointments.map((a) => {
        const [dow, day, mon, time] = formatShort(a.start).split(" ")
        return (
        <li
          key={a.id}
          className={cn(
            "flex items-start gap-3 rounded-xl bg-card p-3 ring-1 ring-foreground/8 transition-all duration-700",
            highlight?.has(a.id) && "bg-primary-subtle ring-primary/40",
            a.status === "CANCELLED" && "opacity-60",
          )}
        >
          <div
            className={cn(
              "flex w-12 shrink-0 flex-col items-center rounded-lg py-1.5 leading-none",
              a.status === "CANCELLED" ? "bg-muted text-muted-foreground" : "bg-gradient-to-b from-primary to-brand text-primary-foreground",
            )}
            aria-hidden
          >
            <span className="text-[10px] font-medium uppercase opacity-80">{dow}</span>
            <span className="text-lg font-bold tabular-nums">{day}</span>
            <span className="text-[10px] uppercase opacity-80">{mon}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{a.doctorName}</p>
            <p className="text-xs text-muted-foreground">
              {a.speciality}
              {a.reason ? ` · ${a.reason}` : ""}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm tabular-nums">
              <Clock3Icon className="size-3.5 text-muted-foreground" aria-hidden />
              <span className="sr-only">{formatFull(a.start)}</span>
              <span aria-hidden>{time}</span>
            </p>
          </div>
          <StatusBadge status={a.status} />
        </li>
        )
      })}
    </ul>
  )
}
