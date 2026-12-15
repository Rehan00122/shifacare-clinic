import { AppShell } from "@/components/kit/app-shell"
import { requirePage } from "@/lib/auth"
import { CLINIC_DATE_LABEL } from "@/lib/clinic"

export default async function PatientLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePage("patient")
  return (
    <AppShell user={{ name: user.name, role: user.role, phone: user.phone }} clinicDate={CLINIC_DATE_LABEL}>
      {children}
    </AppShell>
  )
}
