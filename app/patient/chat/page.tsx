import { PatientApp } from "@/components/chat/patient-app"
import { requirePage } from "@/lib/auth"

export default async function PatientChatPage({ searchParams }: { searchParams: Promise<{ q?: string; c?: string }> }) {
  const user = await requirePage("patient")
  const { q, c } = await searchParams
  return (
    <PatientApp
      firstName={user.name.split(" ")[0]}
      initialInput={typeof q === "string" ? q.slice(0, 500) : ""}
      initialChat={c && /^\d+$/.test(c) ? Number(c) : null}
    />
  )
}
