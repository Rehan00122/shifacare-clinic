import { PatientApp } from "@/components/chat/patient-app"
import { TopBar } from "@/components/kit/top-bar"
import { requirePage } from "@/lib/auth"

export default async function PatientPage() {
  const user = await requirePage("patient")
  return (
    <>
      <TopBar user={{ name: user.name, role: user.role }} />
      <PatientApp firstName={user.name.split(" ")[0]} />
    </>
  )
}
