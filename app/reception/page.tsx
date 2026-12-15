import { AppointmentsBoard } from "@/components/appointments/appointments-board"
import { PageContainer } from "@/components/kit/layout"
import { TopBar } from "@/components/kit/top-bar"
import { requirePage } from "@/lib/auth"

export default async function ReceptionPage() {
  const user = await requirePage("reception")
  return (
    <>
      <TopBar user={{ name: user.name, role: user.role }} />
      <PageContainer>
        <AppointmentsBoard canReset showDoctorFilter eyebrow="Reception desk" title="All appointments" desc="Every booking and change across the clinic, with who made it. Refreshes every 10 seconds." />
      </PageContainer>
    </>
  )
}
