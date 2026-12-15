import { AppointmentsBoard } from "@/components/appointments/appointments-board"
import { PageContainer } from "@/components/kit/layout"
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
        <AppointmentsBoard
          canReset={false}
          showDoctorFilter={false}
          eyebrow={`${d.speciality} · read-only`}
          title={`${user.name} — my schedule`}
          desc={`${workDaysText(d)}, ${d.start}–${d.end}. Patients book and change appointments through the assistant.`}
        />
      </PageContainer>
    </>
  )
}
