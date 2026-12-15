"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { BotIcon, CalendarClockIcon, CalendarDaysIcon, SendHorizontalIcon, SparklesIcon } from "lucide-react"
import { toast } from "sonner"
import { AppointmentList } from "@/components/appointments/appointment-list"
import { AssistantMessage, BotAvatar, LoadingBubble, UserBubble } from "@/components/chat/message-bubble"
import { FormAlert, HeroStat, PageContainer, PageHero, SectionCard } from "@/components/kit/layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { formatShort } from "@/lib/clinic"
import type { Appointment, ChatMessage, ParseResult, Slot } from "@/lib/types"

const STARTERS = [
  "Book a GP appointment on Friday at 11",
  "Move my appointment to Monday, same time",
  "Cancel my appointment",
  "Is the dentist free on Wednesday?",
]

export function PatientApp({ firstName }: { firstName: string }) {
  const [messages, setMessages] = useState<ChatMessage[] | null>(null)
  const [appointments, setAppointments] = useState<Appointment[] | null>(null)
  const [highlight, setHighlight] = useState<Set<number>>(new Set())
  const [pendingUser, setPendingUser] = useState<string | null>(null) // optimistic user bubble
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [input, setInput] = useState("")
  const scroller = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const busy = loading !== null

  const refresh = useCallback(async () => {
    const [h, a] = await Promise.all([api<ChatMessage[]>("/api/chat/history"), api<Appointment[]>("/api/me/appointments")])
    setMessages(h)
    setAppointments((prev) => {
      if (prev) {
        // Flash the appointments that changed so the patient sees the effect of Confirm.
        const before = new Map(prev.map((x) => [x.id, `${x.start}${x.status}`]))
        const changed = a.filter((x) => before.get(x.id) !== `${x.start}${x.status}`).map((x) => x.id)
        if (changed.length) {
          setHighlight(new Set(changed))
          setTimeout(() => setHighlight(new Set()), 2500)
        }
      }
      return a
    })
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount; state is set after await
    refresh().catch((e: Error) => setError(e.message))
  }, [refresh])

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" })
  }, [messages, loading, pendingUser])

  /** Runs one server action with a loading bubble, then reloads chat + appointments. Errors never blank the screen. */
  async function run(loadingText: string, work: () => Promise<void>, userText?: string) {
    setError(null)
    setPendingUser(userText ?? null)
    setLoading(loadingText)
    try {
      await work()
    } catch (e) {
      setError((e as Error).message)
    }
    try {
      await refresh()
    } catch (e) {
      setError((e as Error).message)
    }
    setPendingUser(null)
    setLoading(null)
    inputRef.current?.focus()
  }

  function send(text: string) {
    const message = text.trim()
    if (!message || busy) return
    setInput("")
    run(
      "Reading your message…",
      async () => {
        const r = await api<ParseResult>("/api/chat/parse", { message })
        if (!r.done) {
          setLoading(r.loadingText)
          await api("/api/chat/check", { intent: r.intent })
        }
      },
      message,
    )
  }

  const confirm = (proposalId: number) =>
    run("Confirming with the clinic…", async () => {
      await api("/api/chat/confirm", { proposalId })
      toast.success("Your appointments are updated.")
    })
  const cancel = (proposalId: number) => run("Cancelling the request…", () => api("/api/chat/cancel", { proposalId }).then(() => {}))
  const pick = (messageId: number, slot: Slot) =>
    run("Checking that time…", () => api("/api/chat/pick", { messageId, start: slot.start }).then(() => {}))

  const lastId = messages?.at(-1)?.id
  const upcoming = appointments?.filter((a) => a.status === "BOOKED") ?? []
  const next = upcoming[0] // myAppointments lists BOOKED first, soonest first

  return (
    <PageContainer className="gap-4 lg:h-[calc(100dvh-3.5rem)] lg:overflow-hidden">
      <PageHero
        eyebrow="Patient portal"
        title={`Assalam-o-Alaikum, ${firstName}`}
        desc="Ask in English or Roman Urdu. I check the real schedule — nothing changes until you press Confirm."
      >
        <HeroStat icon={CalendarClockIcon} label="Next visit" value={next ? formatShort(next.start) : appointments ? "None yet" : "…"} />
        <HeroStat icon={SparklesIcon} label="Upcoming" value={appointments ? upcoming.length : "…"} />
      </PageHero>
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[340px_1fr]">
      <SectionCard
        title="My appointments"
        subtitle="Only you can see these"
        icon={CalendarDaysIcon}
        className="order-2 lg:order-1 lg:overflow-y-auto"
      >
        <AppointmentList appointments={appointments} highlight={highlight} />
      </SectionCard>

      <SectionCard
        title="Assistant"
        subtitle="English or Roman Urdu"
        icon={BotIcon}
        actions={
          <span className="flex items-center gap-1.5 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
            <span className="relative flex size-2">
              <span className="live-ping absolute inline-flex size-full rounded-full bg-success" />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
            AI online
          </span>
        }
        className="order-1 flex h-[75dvh] min-h-0 flex-col lg:order-2 lg:h-auto"
        footer={
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
          >
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. parson busy hoon, Friday kar do"
              aria-label="Message the assistant"
              maxLength={500}
              disabled={busy}
              className="h-10 bg-background"
            />
            <Button type="submit" size="icon" className="size-10" disabled={busy || !input.trim()} aria-label="Send">
              <SendHorizontalIcon aria-hidden />
            </Button>
          </form>
        }
      >
        <div ref={scroller} className="chat-surface flex h-full flex-col gap-3 overflow-y-auto p-4" aria-live="polite">
          {!messages && !error && <LoadingBubble text="Loading your chat…" />}
          {messages?.length === 0 && !pendingUser && (
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2">
                <BotAvatar />
                <div className="max-w-[90%] rounded-2xl rounded-bl-sm bg-card px-4 py-2 text-sm shadow-xs ring-1 ring-foreground/8">
                  Hi {firstName}! I can book, move or cancel your appointments. Tell me what you need — nothing changes until you
                  press Confirm.
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pl-9">
                {STARTERS.map((s) => (
                  <Button
                    key={s}
                    variant="outline"
                    size="sm"
                    className="rounded-4xl border-primary/30 bg-card text-xs text-primary hover:bg-primary-subtle"
                    onClick={() => send(s)}
                  >
                    {s}
                  </Button>
                ))}
              </div>
            </div>
          )}
          {messages?.map((m) =>
            m.role === "user" ? (
              <UserBubble key={m.id} text={m.content} />
            ) : (
              <AssistantMessage
                key={m.id}
                message={m}
                isLatest={m.id === lastId}
                busy={busy}
                onConfirm={confirm}
                onCancel={cancel}
                onPick={pick}
              />
            ),
          )}
          {pendingUser && <UserBubble text={pendingUser} />}
          {loading && <LoadingBubble text={loading} />}
          <FormAlert message={error} />
        </div>
      </SectionCard>
      </div>
    </PageContainer>
  )
}
