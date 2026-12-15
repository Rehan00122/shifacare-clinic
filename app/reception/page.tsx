import { CalendarRangeIcon } from "lucide-react"
import { EmptyState, PageContainer, PageHeader, SectionCard } from "@/components/kit/layout"
import { StatusBadge } from "@/components/kit/status-badge"
import { TopBar } from "@/components/kit/top-bar"

// Placeholder — Person D builds the real page from DESIGN_SYSTEM.md §7 (Reception).
export default function ReceptionPage() {
  return (
    <>
      <TopBar user={{ name: "Reception", role: "reception" }} />
      <PageContainer>
        <PageHeader title="All appointments" desc="Every booking and change across the clinic." />
        <SectionCard title="Appointments" icon={CalendarRangeIcon} actions={<StatusBadge status="BOOKED" />}>
          <EmptyState icon={CalendarRangeIcon} title="Table goes here" />
        </SectionCard>
      </PageContainer>
    </>
  )
}
