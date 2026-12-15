import { AppointmentsBoard } from "@/components/appointments/appointments-board"
import { HoursEditor } from "@/components/doctor/hours-editor"
import { PageContainer } from "@/components/kit/layout"
import { AppShell } from "@/components/kit/app-shell"
import { requirePage } from "@/lib/auth"
import { loadHours } from "@/lib/schedule"
import { CLINIC_DATE_LABEL, doctorById, workDaysText } from "@/lib/clinic"

export default async function DoctorPage() {
  const user = await requirePage("doctor")
  await loadHours()
  const d = doctorById(user.doctorId!)!
  return (
    <AppShell user={{ name: user.name, role: user.role }} clinicDate={CLINIC_DATE_LABEL}>
      <PageContainer>
        <AppointmentsBoard
          canReset={false}
          showDoctorFilter={false}
          eyebrow={d.speciality}
          title={`${user.name} — my schedule`}
          desc={`${workDaysText(d)}, ${d.start}–${d.end}. Patients book through the assistant; change your hours below.`}
        />
        <HoursEditor key={`${d.workDays.join()}-${d.start}-${d.end}`} workDays={d.workDays} start={d.start} end={d.end} />
      </PageContainer>
    </AppShell>
  )
}
