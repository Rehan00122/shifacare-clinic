import { BotIcon, CalendarDaysIcon } from "lucide-react"
import { EmptyState, PageContainer, SectionCard } from "@/components/kit/layout"
import { TopBar } from "@/components/kit/top-bar"

// Placeholder — Person C builds the real page from DESIGN_SYSTEM.md §7 (Patient).
export default function PatientPage() {
  return (
    <>
      <TopBar user={{ name: "Patient", role: "patient" }} />
      <PageContainer className="grid lg:grid-cols-[360px_1fr]">
        <SectionCard title="My appointments" icon={CalendarDaysIcon}>
          <EmptyState icon={CalendarDaysIcon} title="No appointments yet" description="Ask the assistant to book one." />
        </SectionCard>
        <SectionCard title="Assistant" icon={BotIcon}>
          <EmptyState icon={BotIcon} title="Chat goes here" />
        </SectionCard>
      </PageContainer>
    </>
  )
}
