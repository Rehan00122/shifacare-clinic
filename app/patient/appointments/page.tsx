import { AppointmentsView } from "@/components/patient/appointments-view"
import { PageContainer, PageHero } from "@/components/kit/layout"
import { requirePage } from "@/lib/auth"
import { myAppointments } from "@/lib/booking"

export default async function PatientAppointmentsPage() {
  const user = await requirePage("patient")
  return (
    <PageContainer>
      <PageHero eyebrow="My appointments" title="Appointments" desc="Every visit you have booked, with its full history. Changes go through the assistant and need your Confirm." />
      <AppointmentsView appointments={await myAppointments(user.id)} />
    </PageContainer>
  )
}
