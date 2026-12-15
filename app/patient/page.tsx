import Link from "next/link"
import { ArrowRightIcon, BotIcon, CalendarClockIcon, CalendarDaysIcon, MessagesSquareIcon, SparklesIcon } from "lucide-react"
import { AppointmentList } from "@/components/appointments/appointment-list"
import { HeroStat, PageContainer, PageHero, SectionCard } from "@/components/kit/layout"
import { Button } from "@/components/ui/button"
import { requirePage } from "@/lib/auth"
import { myAppointments } from "@/lib/booking"
import { listConversations } from "@/lib/chat"
import { formatShort } from "@/lib/clinic"

const QUICK = [
  "Book a GP appointment on Friday at 11",
  "Move my appointment to Monday, same time",
  "Is the dentist free on Wednesday?",
  "parson busy hoon, Friday kar do",
]

export default async function PatientDashboard() {
  const user = await requirePage("patient")
  const [appointments, chats] = await Promise.all([myAppointments(user.id), listConversations(user.id)])
  const upcoming = appointments.filter((a) => a.status === "BOOKED") // booked first, soonest first
  const savedChats = chats.filter((c) => c.messages > 0)

  return (
    <PageContainer>
      <PageHero
        eyebrow="Dashboard"
        title={`Assalam-o-Alaikum, ${user.name.split(" ")[0]}`}
        desc="Ask in English or Roman Urdu. I check the real schedule — nothing changes until you press Confirm."
      >
        <HeroStat icon={CalendarClockIcon} label="Next visit" value={upcoming[0] ? formatShort(upcoming[0].start) : "None yet"} />
        <HeroStat icon={SparklesIcon} label="Upcoming" value={upcoming.length} />
        <HeroStat icon={MessagesSquareIcon} label="Saved chats" value={savedChats.length} />
      </PageHero>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <SectionCard
          title="Upcoming appointments"
          subtitle="Only you can see these"
          icon={CalendarDaysIcon}
          actions={
            <Button variant="ghost" size="sm" render={<Link href="/patient/appointments" />} nativeButton={false}>
              View details <ArrowRightIcon data-icon="inline-end" aria-hidden />
            </Button>
          }
        >
          <AppointmentList appointments={upcoming} empty="Nothing booked. Ask the assistant to book a visit." />
        </SectionCard>

        <div className="flex flex-col gap-4">
          <SectionCard title="Ask the assistant" subtitle="Tap one to start, then press Send" icon={BotIcon}>
            <div className="flex flex-col gap-2 p-3">
              {QUICK.map((q) => (
                <Link
                  key={q}
                  href={`/patient/chat?q=${encodeURIComponent(q)}`}
                  className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ring-1 ring-foreground/8 transition-colors hover:bg-primary-subtle hover:ring-primary/30"
                >
                  {q}
                  <ArrowRightIcon className="size-4 shrink-0 text-primary" aria-hidden />
                </Link>
              ))}
              <Button className="mt-1" render={<Link href="/patient/chat" />} nativeButton={false}>
                <BotIcon data-icon="inline-start" aria-hidden /> Open the assistant
              </Button>
            </div>
          </SectionCard>

          <SectionCard title="Recent chats" subtitle="Saved — open any to read it again" icon={MessagesSquareIcon}>
            {savedChats.length ? (
              <ul className="flex flex-col p-2">
                {savedChats.slice(0, 5).map((c) => (
                  <li key={c.id}>
                    <Link
                      href={c.current ? "/patient/chat" : `/patient/chat?c=${c.id}`}
                      className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-muted"
                    >
                      <span className="min-w-0 flex-1 truncate">{c.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{c.current ? "Current" : c.startedAt}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-4 text-sm text-muted-foreground">No chats yet.</p>
            )}
          </SectionCard>
        </div>
      </div>
    </PageContainer>
  )
}
