import { AppointmentsBoard } from "@/components/appointments/appointments-board"
import { PageContainer, PageHeader } from "@/components/kit/layout"
import { TopBar } from "@/components/kit/top-bar"
import { requirePage } from "@/lib/auth"

export default async function ReceptionPage() {
  const user = await requirePage("reception")
  return (
    <>
      <TopBar user={{ name: user.name, role: user.role }} />
      <PageContainer>
        <PageHeader title="All appointments" desc="Every booking and change across the clinic, with who made it." />
        <AppointmentsBoard canReset showDoctorFilter />
      </PageContainer>
    </>
  )
}
