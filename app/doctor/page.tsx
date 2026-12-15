import { AppointmentsBoard } from "@/components/appointments/appointments-board"
import { PageContainer, PageHeader } from "@/components/kit/layout"
import { TopBar } from "@/components/kit/top-bar"
import { requirePage } from "@/lib/auth"
import { doctorById, workDaysText } from "@/lib/clinic"

export default async function DoctorPage() {
  const user = await requirePage("doctor")
  const d = doctorById(user.doctorId!)!
  return (
    <>
      <TopBar user={{ name: user.name, role: user.role }} />
      <PageContainer>
        <PageHeader title="My schedule" desc={`${d.speciality} · ${workDaysText(d)}, ${d.start}–${d.end}. Read-only.`} />
        <AppointmentsBoard canReset={false} showDoctorFilter={false} />
      </PageContainer>
    </>
  )
}
