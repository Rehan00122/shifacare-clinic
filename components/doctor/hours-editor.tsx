"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Clock3Icon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { FormAlert, SectionCard } from "@/components/kit/layout"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { api } from "@/lib/api"

const DAYS = [
  [1, "Mon"],
  [2, "Tue"],
  [3, "Wed"],
  [4, "Thu"],
  [5, "Fri"],
] as const
// 07:00 … 21:00 in 30-minute steps
const TIMES = Array.from({ length: 29 }, (_, i) => {
  const m = 7 * 60 + i * 30
  const t = `${String(Math.floor(m / 60)).padStart(2, "0")}:${m % 60 ? "30" : "00"}`
  return { value: t, label: t }
})

/** The doctor's own working hours. Saving changes what patients can book right away (existing bookings stay). */
export function HoursEditor({ workDays, start, end }: { workDays: number[]; start: string; end: string }) {
  const router = useRouter()
  const [days, setDays] = useState<number[]>(workDays)
  const [from, setFrom] = useState(start)
  const [to, setTo] = useState(end)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const changed = days.join() !== workDays.join() || from !== start || to !== end

  async function save() {
    setBusy(true)
    setError(null)
    try {
      const { outside } = await api<{ outside: number }>("/api/doctor/hours", { workDays: days, start: from, end: to })
      toast.success(
        outside
          ? `Hours saved. ${outside} booked appointment${outside > 1 ? "s are" : " is"} outside the new hours — still booked; reception can follow up.`
          : "Hours saved. Patients can now book these times.",
      )
      router.refresh()
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }

  const timeSelect = (id: string, label: string, value: string, set: (v: string) => void) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select items={TIMES} value={value} onValueChange={(v) => v && set(v as string)}>
        <SelectTrigger id={id} className="h-9 w-28" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {TIMES.map((t) => (
            <SelectItem key={t.value} value={t.value}>
              {t.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )

  return (
    <SectionCard title="My working hours" subtitle="Patients can only book inside these hours" icon={Clock3Icon}>
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Days</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Working days">
            {DAYS.map(([d, label]) => {
              const on = days.includes(d)
              return (
                <Button
                  key={d}
                  type="button"
                  size="sm"
                  variant={on ? "default" : "outline"}
                  aria-pressed={on}
                  className="w-14"
                  onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d].sort())}
                >
                  {label}
                </Button>
              )
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          {timeSelect("hours-start", "From", from, setFrom)}
          {timeSelect("hours-end", "To", to, setTo)}
          <Button onClick={save} disabled={busy || !changed || !days.length || to <= from} className="h-9">
            {busy && <Loader2Icon className="animate-spin" data-icon="inline-start" aria-hidden />}
            Save hours
          </Button>
        </div>
        {to <= from && <p className="text-sm text-destructive">The end time must be after the start time.</p>}
        <p className="text-xs text-muted-foreground">Last appointment starts 30 minutes before the end time. The clinic is closed at weekends.</p>
        <FormAlert message={error} />
      </div>
    </SectionCard>
  )
}
