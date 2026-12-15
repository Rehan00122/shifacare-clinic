import { formatShort } from "@/lib/clinic"
import type { ChangeEntry } from "@/lib/types"

/** One history line. `self` names the viewer's own role ("you") on the patient's pages. */
export function historyText(h: ChangeEntry, self?: string) {
  const by = `by ${h.by === self ? "you" : h.by}`
  if (h.action === "RESCHEDULED") return `Moved ${formatShort(h.oldStart!)} → ${formatShort(h.newStart!)} ${by}`
  if (h.action === "CANCELLED") return `Cancelled ${by}`
  return `Booked ${by}`
}
