"use client"

import { CalendarDaysIcon, Clock3Icon } from "lucide-react"
import { cn } from "cn"
import { EmptyState } from "@/components/kit/layout"
import { StatusBadge } from "@/components/kit/status-badge"
import { Skeleton } from "@/components/ui/skeleton"
import { formatFull } from "@/lib/clinic"
import type { Appointment } from "@/lib/types"

export function AppointmentList({
  appointments,
  highlight,
}: {
  appointments: Appointment[] | null
  highlight: Set<number>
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
    return <EmptyState icon={CalendarDaysIcon} title="No appointments yet" description="Ask the assistant to book one." />
  }
  return (
    <ul className="flex flex-col divide-y">
      {appointments.map((a) => (
        <li
          key={a.id}
          className={cn(
            "flex items-start justify-between gap-3 px-4 py-3 transition-colors duration-700",
            highlight.has(a.id) && "bg-primary-subtle",
            a.status === "CANCELLED" && "opacity-60",
          )}
        >
          <div className="min-w-0">
            <p className="font-medium">{a.doctorName}</p>
            <p className="text-xs text-muted-foreground">
              {a.speciality}
              {a.reason ? ` · ${a.reason}` : ""}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm tabular-nums">
              <Clock3Icon className="size-3.5 text-muted-foreground" aria-hidden />
              {formatFull(a.start)}
            </p>
          </div>
          <StatusBadge status={a.status} />
        </li>
      ))}
    </ul>
  )
}
