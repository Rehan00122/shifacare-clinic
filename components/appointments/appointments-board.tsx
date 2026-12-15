"use client"

import { useCallback, useEffect, useState } from "react"
import { CalendarCheckIcon, CalendarRangeIcon, CalendarXIcon, HistoryIcon, RefreshCwIcon, RotateCcwIcon } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { EmptyState, FormAlert, HeroStat, PageHero, SectionCard } from "@/components/kit/layout"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "@/lib/api"
import { DOCTORS, formatFull, formatShort } from "@/lib/clinic"
import type { Appointment, ChangeEntry } from "@/lib/types"

const DOCTOR_ITEMS = [{ value: "all", label: "All doctors" }, ...DOCTORS.map((d) => ({ value: String(d.id), label: d.name }))]

function historyText(h: ChangeEntry) {
  const by = `by ${h.by}`
  if (h.action === "RESCHEDULED") return `Moved ${formatShort(h.oldStart!)} → ${formatShort(h.newStart!)} ${by}`
  if (h.action === "CANCELLED") return `Cancelled ${by}`
  return `Booked ${by}`
}

/** Reception: every appointment + filters + Reset. Doctor: own list only (server enforces it). */
export function AppointmentsBoard({
  canReset,
  showDoctorFilter,
  eyebrow,
  title,
  desc,
}: {
  canReset: boolean
  showDoctorFilter: boolean
  eyebrow: string
  title: string
  desc: string
}) {
  const [rows, setRows] = useState<Appointment[] | null>(null)
  const [doctor, setDoctor] = useState("all")
  const [date, setDate] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetting, setResetting] = useState(false)

  const load = useCallback(async () => {
    const q = new URLSearchParams()
    if (doctor !== "all") q.set("doctorId", doctor)
    if (date) q.set("date", date)
    try {
      setRows(await api<Appointment[]>(`/api/reception/appointments?${q}`))
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [doctor, date])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount/filter change; state is set after await
    load()
    const t = setInterval(load, 10_000) // patients change things from their own screens
    return () => clearInterval(t)
  }, [load])

  async function reset() {
    setResetting(true)
    try {
      await api("/api/reception/reset", {})
      toast.success("Demo data reset to the original 3 appointments.")
      setResetOpen(false)
      await load()
    } catch (e) {
      toast.error((e as Error).message)
    }
    setResetting(false)
  }

  const booked = rows?.filter((r) => r.status === "BOOKED").length ?? 0
  const changed = rows?.filter((r) => r.history?.some((h) => h.action !== "BOOKED" || h.by === "patient")).length ?? 0

  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} desc={desc}>
        <HeroStat icon={CalendarCheckIcon} label="Booked" value={rows ? booked : "…"} />
        <HeroStat icon={CalendarXIcon} label="Cancelled" value={rows ? rows.length - booked : "…"} />
        <HeroStat icon={HistoryIcon} label="Changed via chat" value={rows ? changed : "…"} />
      </PageHero>
      <SectionCard
        title="Appointments"
        subtitle={rows ? `${rows.length} shown · auto-refresh 10 s` : "Loading…"}
        icon={CalendarRangeIcon}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={load} aria-label="Refresh">
              <RefreshCwIcon data-icon="inline-start" aria-hidden />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            {canReset && (
              <Button variant="outline" size="sm" onClick={() => setResetOpen(true)}>
                <RotateCcwIcon data-icon="inline-start" aria-hidden />
                Reset demo data
              </Button>
            )}
          </div>
        }
      >
        <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
          {showDoctorFilter && (
            <div className="flex flex-col gap-1.5">
              <Label>Doctor</Label>
              <Select items={DOCTOR_ITEMS} value={doctor} onValueChange={(v) => setDoctor((v as string) ?? "all")}>
                <SelectTrigger className="h-9 min-w-48" aria-label="Filter by doctor">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOCTOR_ITEMS.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="date-filter">Date</Label>
            <Input id="date-filter" type="date" className="h-9 w-44" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          {(date || doctor !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9"
              onClick={() => {
                setDate("")
                setDoctor("all")
              }}
            >
              Clear filters
            </Button>
          )}
        </div>

        <div className="px-4 pt-3 empty:hidden">
          <FormAlert message={error} />
        </div>

        {!rows ? (
          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={CalendarRangeIcon} title="No appointments" description="Nothing matches these filters." />
        ) : (
          <Table>
            <TableHeader className="bg-muted/60 [&_th]:text-[11px] [&_th]:font-semibold [&_th]:tracking-wide [&_th]:text-muted-foreground [&_th]:uppercase">
              <TableRow>
                <TableHead className="pl-4">When</TableHead>
                <TableHead>Patient</TableHead>
                {showDoctorFilter && <TableHead>Doctor</TableHead>}
                <TableHead>Status</TableHead>
                <TableHead className="pr-4">History</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((a) => (
                <TableRow key={a.id} className={a.status === "CANCELLED" ? "opacity-60" : undefined}>
                  <TableCell className="pl-4 font-medium tabular-nums">{formatFull(a.start)}</TableCell>
                  <TableCell>
                    {a.patientName}
                    {a.reason && <span className="block text-xs text-muted-foreground">{a.reason}</span>}
                  </TableCell>
                  {showDoctorFilter && (
                    <TableCell>
                      {a.doctorName}
                      <span className="block text-xs text-muted-foreground">{a.speciality}</span>
                    </TableCell>
                  )}
                  <TableCell>
                    <StatusBadge status={a.status} />
                  </TableCell>
                  <TableCell className="pr-4 text-xs whitespace-normal text-muted-foreground">
                    {a.history?.length ? a.history.map((h, i) => <span key={i} className="block">{historyText(h)}</span>) : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </SectionCard>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset demo data?"
        description="All bookings, changes and chats are deleted and the original 3 appointments come back. Logins stay the same."
        confirmLabel="Reset"
        destructive
        busy={resetting}
        onConfirm={reset}
      />
    </>
  )
}
