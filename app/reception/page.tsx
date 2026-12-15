import { AppointmentsBoard } from "@/components/appointments/appointments-board"
import { PageContainer } from "@/components/kit/layout"
import { AppShell } from "@/components/kit/app-shell"
import { requirePage } from "@/lib/auth"
import { CLINIC_DATE_LABEL } from "@/lib/clinic"

export default async function ReceptionPage() {
  const user = await requirePage("reception")
  return (
    <AppShell user={{ name: user.name, role: user.role }} clinicDate={CLINIC_DATE_LABEL}>
      <PageContainer>
        <AppointmentsBoard canReset showDoctorFilter eyebrow="Reception desk" title="All appointments" desc="Every booking and change across the clinic, with who made it. Refreshes every 10 seconds." />
      </PageContainer>
    </AppShell>
  )
}
