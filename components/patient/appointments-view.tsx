"use client"

import { useState } from "react"
import Link from "next/link"
import { CalendarDaysIcon, CalendarXIcon, Clock3Icon, HistoryIcon, RepeatIcon, StethoscopeIcon } from "lucide-react"
import { cn } from "cn"
import { historyText } from "@/components/appointments/history-text"
import { EmptyState, SectionCard } from "@/components/kit/layout"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { formatFull, formatShort } from "@/lib/clinic"
import type { Appointment } from "@/lib/types"

const chatLink = (q: string) => `/patient/chat?q=${encodeURIComponent(q)}`

/** List on the left, details of the picked one on the right (stacked on phones). */
export function AppointmentsView({ appointments }: { appointments: Appointment[] }) {
  const [selectedId, setSelectedId] = useState(appointments[0]?.id)
  const a = appointments.find((x) => x.id === selectedId)

  if (!appointments.length) {
    return (
      <SectionCard title="No appointments" icon={CalendarDaysIcon}>
        <EmptyState icon={CalendarDaysIcon} title="Nothing booked yet" description="Ask the assistant to book your first visit." />
      </SectionCard>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
      <SectionCard title="All visits" subtitle={`${appointments.length} total`} icon={CalendarDaysIcon}>
        <ul className="flex flex-col gap-2 p-3">
          {appointments.map((x) => {
            const [dow, day, mon, time] = formatShort(x.start).split(" ")
            return (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(x.id)
                    document.getElementById("appointment-detail")?.scrollIntoView({ behavior: "smooth", block: "nearest" })
                  }}
                  aria-pressed={x.id === selectedId}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl p-2.5 text-left ring-1 ring-foreground/8 transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                    x.id === selectedId && "bg-primary-subtle ring-primary/40 hover:bg-primary-subtle",
                    x.status === "CANCELLED" && "opacity-60",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex w-11 shrink-0 flex-col items-center rounded-lg py-1 leading-none",
                      x.status === "CANCELLED" ? "bg-muted text-muted-foreground" : "bg-gradient-to-b from-primary to-brand text-primary-foreground",
                    )}
                  >
                    <span className="text-[10px] uppercase opacity-80">{dow}</span>
                    <span className="text-base font-bold tabular-nums">{day}</span>
                    <span className="text-[10px] uppercase opacity-80">{mon}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{x.doctorName}</span>
                    <span className="block text-xs text-muted-foreground tabular-nums">
                      <span className="sr-only">{formatFull(x.start)}</span>
                      <span aria-hidden>{time}</span> · {x.speciality}
                    </span>
                  </span>
                  <StatusBadge status={x.status} />
                </button>
              </li>
            )
          })}
        </ul>
      </SectionCard>

      {a && (
        <SectionCard title="Appointment details" icon={StethoscopeIcon} actions={<StatusBadge status={a.status} />} className="scroll-mt-20">
          <div id="appointment-detail" className="flex flex-col gap-5 p-4 md:p-5">
            <div>
              <p className="text-xl font-semibold">{a.doctorName}</p>
              <p className="text-sm text-muted-foreground">{a.speciality}</p>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-muted/60 p-3">
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock3Icon className="size-3.5" aria-hidden /> When
                </dt>
                <dd className="mt-1 font-medium">{formatFull(a.start)}</dd>
              </div>
              <div className="rounded-xl bg-muted/60 p-3">
                <dt className="text-xs text-muted-foreground">Reason / note</dt>
                <dd className="mt-1 font-medium">{a.reason ?? "—"}</dd>
              </div>
            </dl>

            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                <HistoryIcon className="size-4 text-primary" aria-hidden /> History
              </h3>
              {a.history?.length ? (
                <ol className="mt-2 flex flex-col gap-2 border-l-2 border-primary/20 pl-4">
                  {a.history.map((h, i) => (
                    <li key={i} className="relative text-sm">
                      <span aria-hidden className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-primary" />
                      {historyText(h, "patient")}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">Booked before the assistant — no changes yet.</p>
              )}
            </div>

            {a.status === "BOOKED" && (
              <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row">
                <Button render={<Link href={chatLink(`Move my ${a.doctorName} appointment on ${formatShort(a.start)} to `)} />} nativeButton={false}>
                  <RepeatIcon data-icon="inline-start" aria-hidden /> Reschedule with assistant
                </Button>
                <Button
                  variant="outline"
                  className="text-destructive"
                  render={<Link href={chatLink(`Cancel my ${a.doctorName} appointment on ${formatShort(a.start)}`)} />}
                  nativeButton={false}
                >
                  <CalendarXIcon data-icon="inline-start" aria-hidden /> Cancel with assistant
                </Button>
              </div>
            )}
          </div>
        </SectionCard>
      )}
    </div>
  )
}
