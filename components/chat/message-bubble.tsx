"use client"

import { ArrowRightIcon, BotIcon, CheckIcon, CircleAlertIcon, CircleCheckIcon, Loader2Icon, SirenIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/kit/status-badge"
import { doctorById, formatFull, formatShort } from "@/lib/clinic"
import type { ChatMessage, ConfirmCard, Slot } from "@/lib/types"

/** Small bot avatar shown next to assistant messages. */
export function BotAvatar() {
  return (
    <span aria-hidden className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-primary shadow-sm">
      <BotIcon className="size-3.5 text-hero-accent" />
    </span>
  )
}

export function UserBubble({ text }: { text: string }) {
  return (
    <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-sm bg-gradient-to-br from-primary to-brand px-4 py-2 text-sm break-words whitespace-pre-line text-primary-foreground shadow-sm">
      {text}
    </div>
  )
}

export function LoadingBubble({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2">
      <BotAvatar />
      <div
        role="status"
        aria-live="polite"
        className="flex max-w-[85%] items-center gap-2 rounded-2xl rounded-bl-sm bg-card px-4 py-2 text-sm text-muted-foreground shadow-xs ring-1 ring-foreground/8"
      >
        <Loader2Icon className="size-3.5 shrink-0 animate-spin text-primary" aria-hidden />
        {text}
      </div>
    </div>
  )
}

const CARD_TITLE = { book: "Book appointment?", reschedule: "Move appointment?", cancel: "Cancel appointment?" }

function ConfirmCardView({
  card,
  busy,
  onConfirm,
  onCancel,
}: {
  card: ConfirmCard
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div className="mt-2 rounded-xl border-l-4 border-primary bg-card p-4 text-foreground shadow-sm ring-1 ring-foreground/10">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold">{CARD_TITLE[card.action]}</p>
        {card.status !== "PENDING" && <StatusBadge status={card.status} />}
      </div>
      <p className="text-xs text-muted-foreground">{card.doctorName}</p>
      <div className="mt-3 flex flex-col gap-1.5 text-sm tabular-nums sm:flex-row sm:items-center sm:gap-2">
        {card.oldStart && (
          <span className={cn(card.action !== "book" && "text-muted-foreground", card.action !== "cancel" && "line-through")}>
            {formatFull(card.oldStart)}
          </span>
        )}
        {card.oldStart && card.newStart && <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground" aria-label="to" />}
        {card.newStart && <span className="font-semibold">{formatFull(card.newStart)}</span>}
      </div>
      {card.status === "PENDING" && (
        <div className="mt-4 flex gap-2">
          <Button onClick={onConfirm} disabled={busy}>
            <CheckIcon data-icon="inline-start" aria-hidden />
            Confirm
          </Button>
          <Button variant="outline" onClick={onCancel} disabled={busy}>
            <XIcon data-icon="inline-start" aria-hidden />
            Cancel
          </Button>
        </div>
      )}
    </div>
  )
}

function SlotChips({ slots, active, onPick }: { slots: Slot[]; active: boolean; onPick: (s: Slot) => void }) {
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {slots.map((s) => (
        <Button
          key={s.start}
          variant="outline"
          size="sm"
          className="rounded-4xl border-primary/30 bg-card text-xs text-primary tabular-nums hover:bg-primary-subtle"
          disabled={!active}
          onClick={() => onPick(s)}
          aria-label={`Choose ${formatFull(s.start)} with ${doctorById(s.doctorId)?.name ?? "the doctor"}`}
        >
          {formatShort(s.start).replace(/ (\d\d:\d\d)$/, " · $1")}
        </Button>
      ))}
    </div>
  )
}

export function AssistantMessage({
  message,
  isLatest,
  busy,
  onConfirm,
  onCancel,
  onPick,
}: {
  message: ChatMessage
  isLatest: boolean
  busy: boolean
  onConfirm: (proposalId: number) => void
  onCancel: (proposalId: number) => void
  onPick: (messageId: number, slot: Slot) => void
}) {
  const { kind } = message
  if (kind === "emergency") {
    return (
      <div role="alert" className="max-w-[90%] rounded-xl bg-error/10 p-4 text-error ring-1 ring-error/30">
        <p className="flex items-center gap-2 text-base font-bold">
          <SirenIcon className="size-5" aria-hidden />
          Call 1122 now
        </p>
        <p className="mt-1 text-sm">{message.content}</p>
      </div>
    )
  }

  const Icon = kind === "success" ? CircleCheckIcon : kind === "error" ? CircleAlertIcon : null
  return (
    <div className="flex max-w-[92%] items-start gap-2">
      <BotAvatar />
      <div className="min-w-0">
      <div
        className={cn(
          "flex gap-2 rounded-2xl rounded-bl-sm px-4 py-2 text-sm break-words whitespace-pre-line shadow-xs",
          kind === "success"
            ? "bg-success/10 text-success ring-1 ring-success/20"
            : kind === "error"
              ? "bg-error/10 text-error ring-1 ring-error/20"
              : "bg-card ring-1 ring-foreground/8",
        )}
      >
        {Icon && <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />}
        <span>{message.content}</span>
      </div>
      {message.card && (
        <ConfirmCardView
          card={message.card}
          busy={busy}
          onConfirm={() => onConfirm(message.card!.proposalId)}
          onCancel={() => onCancel(message.card!.proposalId)}
        />
      )}
      {message.alternatives && message.offerAction && (
        <SlotChips slots={message.alternatives} active={isLatest && !busy} onPick={(s) => onPick(message.id, s)} />
      )}
      </div>
    </div>
  )
}
