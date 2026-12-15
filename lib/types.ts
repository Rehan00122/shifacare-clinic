// Shared contract between backend and UI. See PROJECT.md §5.

export type Role = "patient" | "reception" | "doctor"

export interface SessionUser {
  id: number
  email: string
  name: string
  role: Role
  doctorId: number | null
  phone: string | null
}

export type IntentAction =
  | "book"
  | "reschedule"
  | "cancel"
  | "list" // show my appointments
  | "availability" // "is Dr Nadia free on Friday?"
  | "emergency"
  | "refuse"
  | "clarify"
  | "smalltalk"

export interface Intent {
  action: IntentAction
  appointmentId: number | null // reschedule/cancel: must be the patient's own
  doctorId: number | null // 1 Nadia, 2 Kashif, 3 Amna
  date: string | null // YYYY-MM-DD
  time: string | null // HH:MM 24h
  reply: string | null // only for clarify / smalltalk / refuse
}

export interface Slot {
  doctorId: number
  start: string // YYYY-MM-DDTHH:MM (Karachi local)
}

export interface ConfirmCard {
  proposalId: number
  action: "book" | "reschedule" | "cancel"
  doctorName: string
  oldStart: string | null
  newStart: string | null
  status: "PENDING" | "CONFIRMED" | "CANCELLED"
}

export type MessageKind = "normal" | "success" | "error" | "emergency"

export interface ChatMessage {
  id: number
  role: "user" | "assistant"
  kind: MessageKind
  content: string
  card: ConfirmCard | null
  alternatives: Slot[] | null // rendered as clickable chips
  offerAction: "book" | "reschedule" | null // what clicking a chip does
}

export interface ChangeEntry {
  action: string // BOOKED | RESCHEDULED | CANCELLED
  oldStart: string | null
  newStart: string | null
  by: string // patient | reception
}

export interface Appointment {
  id: number
  doctorId: number
  doctorName: string
  speciality: string
  patientName: string
  patientPhone?: string | null // staff views only (allAppointments)
  start: string // YYYY-MM-DDTHH:MM
  status: "BOOKED" | "CANCELLED"
  reason: string | null
  history?: ChangeEntry[]
}

/** /api/chat/parse response. done → refetch history; otherwise show loadingText and POST intent to /api/chat/check. */
export type ParseResult = { done: true } | { done: false; intent: Intent; loadingText: string }
