"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { BotIcon, CalendarDaysIcon, MessagesSquareIcon, SendHorizontalIcon, SquarePenIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { AppointmentList } from "@/components/appointments/appointment-list"
import { AssistantMessage, BotAvatar, LoadingBubble, UserBubble } from "@/components/chat/message-bubble"
import { FormAlert, PageContainer, SectionCard } from "@/components/kit/layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import type { ConversationSummary } from "@/lib/chat"
import type { Appointment, ChatMessage, ParseResult, Slot } from "@/lib/types"

const STARTERS = [
  "Book a GP appointment on Friday at 11",
  "Move my appointment to Monday, same time",
  "Cancel my appointment",
  "Is the dentist free on Wednesday?",
]

export function PatientApp({
  firstName,
  initialInput = "",
  initialChat = null,
}: {
  firstName: string
  initialInput?: string
  initialChat?: number | null
}) {
  const [messages, setMessages] = useState<ChatMessage[] | null>(null)
  const [chats, setChats] = useState<ConversationSummary[] | null>(null)
  const [appointments, setAppointments] = useState<Appointment[] | null>(null)
  const [highlight, setHighlight] = useState<Set<number>>(new Set())
  const [pendingUser, setPendingUser] = useState<string | null>(null) // optimistic user bubble
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [input, setInput] = useState(initialInput)
  const scroller = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const busy = loading !== null

  const refresh = useCallback(async () => {
    const [h, a, c] = await Promise.all([
      api<ChatMessage[]>("/api/chat/history"),
      api<Appointment[]>("/api/me/appointments"),
      api<ConversationSummary[]>("/api/chat/conversations"),
    ])
    setMessages(h)
    setChats(c)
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
    // ?c=ID (from the dashboard) continues that chat first; state is only set after the awaits.
    ;(initialChat ? api("/api/chat/open", { conversationId: initialChat }) : Promise.resolve())
      .then(refresh)
      .catch((e: Error) => setError(e.message))
    if (initialInput) inputRef.current?.focus()
    if (initialInput || initialChat) window.history.replaceState(null, "", "/patient/chat") // a reload shouldn't redo it
  }, [refresh, initialChat, initialInput])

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

  /** Continue a saved chat; it becomes the current one. */
  const openChat = (conversationId: number) =>
    run("Opening chat…", () => api("/api/chat/open", { conversationId }).then(() => {}))

  const newChat = () =>
    run("Starting a new chat…", () => api("/api/chat/new", {}).then(() => void toast.success("New chat started. Your old chat is saved.")))

  const lastId = messages?.at(-1)?.id
  const current = chats?.find((c) => c.current)

  return (
    <PageContainer className="gap-4 lg:h-dvh lg:overflow-hidden">
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <SectionCard
        title="Assistant"
        subtitle="English or Roman Urdu"
        icon={BotIcon}
        actions={
          <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success sm:flex">
            <span className="relative flex size-2">
              <span className="live-ping absolute inline-flex size-full rounded-full bg-success" />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
            AI online
          </span>
          <Button size="sm" variant="outline" onClick={newChat} disabled={busy || current?.messages === 0}>
            <SquarePenIcon data-icon="inline-start" aria-hidden /> New chat
          </Button>
          </div>
        }
        className="flex h-[calc(100dvh-9.5rem)] min-h-0 flex-col md:h-[calc(100dvh-3rem)] lg:h-auto"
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
                    disabled={busy}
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

      <div className="flex min-h-0 flex-col gap-4 lg:overflow-y-auto">
        <SectionCard title="Chats" subtitle="Saved — tap one to continue it" icon={MessagesSquareIcon}>
          <ul className="flex max-h-56 flex-col overflow-y-auto p-2">
            {!chats && <li className="p-2 text-sm text-muted-foreground">Loading…</li>}
            {chats?.filter((c) => c.current || c.messages > 0).map((c) => {
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => !c.current && openChat(c.id)}
                    aria-current={c.current ? "true" : undefined}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-muted disabled:opacity-60",
                      c.current && "bg-primary-subtle font-medium text-primary hover:bg-primary-subtle",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{c.current && c.messages === 0 ? "New chat" : c.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{c.current ? "Open" : c.startedAt}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </SectionCard>
        <SectionCard title="My appointments" subtitle="Only you can see these" icon={CalendarDaysIcon}>
          <AppointmentList appointments={appointments} highlight={highlight} />
        </SectionCard>
      </div>
      </div>
    </PageContainer>
  )
}
