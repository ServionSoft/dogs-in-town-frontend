"use client"

import { CalendarClockIcon, DogIcon, InboxIcon, LogOutIcon, WalletIcon, type LucideIcon } from "lucide-react"
import { useState } from "react"

import { StaffBookingTable } from "@/app/(backoffice)/staff/_components/staff-booking-table"
import { LabelledField } from "@/components/backoffice/labelled-field"
import { StatTile } from "@/components/backoffice/stat-tile"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Input } from "@/components/ui/input"
import { useApi } from "@/hooks/use-api"
import { useSession } from "@/hooks/use-session"
import { getStaffToday, type StaffToday } from "@/lib/api/staff-bookings"
import { formatDateLong, todaySydney } from "@/lib/format"

type SectionKey = keyof Omit<StaffToday, "date" | "siteName" | "capacity">

const OCCUPANCY_LABEL = {
  available: "Available",
  nearly_full: "Nearly full",
  full: "Full",
  unknown: "Unknown",
} as const

const SECTIONS: { key: SectionKey; title: string; empty: string; icon: LucideIcon; attention?: boolean }[] = [
  { key: "arrivals", title: "Arrivals", empty: "No arrivals.", icon: CalendarClockIcon },
  { key: "onSite", title: "On site", empty: "Nobody is checked in.", icon: DogIcon },
  { key: "departures", title: "Departures", empty: "Nobody is waiting to leave.", icon: LogOutIcon },
  { key: "requests", title: "Requests", empty: "No requests for this day.", icon: InboxIcon, attention: true },
  { key: "unpaid", title: "Unpaid", empty: "No balances due.", icon: WalletIcon, attention: true },
]

export function TodayPage() {
  const { session } = useSession()
  const [date, setDate] = useState(todaySydney)
  const siteId = session?.activeSiteId ?? null
  const board = useApi(siteId && date ? `staff-today:${siteId}:${date}` : null, () => getStaffToday(date))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Today"
        description={board.data ? `${board.data.siteName} · ${formatDateLong(board.data.date)}` : "The day at this site."}
        actions={
          <LabelledField id="today-date" label="Date" className="w-44">
            <Input id="today-date" type="date" className="bg-card" value={date} onChange={(event) => setDate(event.target.value)} />
          </LabelledField>
        }
      />
      <QueryState data={board.data} loading={board.loading} error={board.error} onRetry={board.reload}>
        {(data) => (
          <div className="flex flex-col gap-8">
            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label={`${data.siteName} capacity`}>
              <CapacityTile label="Total capacity" value={data.capacity.total} />
              <CapacityTile label="Booked places" value={data.capacity.booked} />
              <CapacityTile label="Remaining places" value={data.capacity.remaining} />
              <CapacityTile label="Occupancy" value={OCCUPANCY_LABEL[data.capacity.status]} hint={`${data.capacity.onSite} on site`} />
            </section>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {SECTIONS.map((section) => {
                const count = data[section.key].length
                return (
                  <StatTile
                    key={section.key}
                    href={`#${section.key}`}
                    icon={section.icon}
                    label={section.title}
                    value={count}
                    tone={section.attention && count > 0 ? "attention" : "default"}
                  />
                )
              })}
            </div>
            {SECTIONS.map((section) => (
              <section key={section.key} id={section.key} className="flex scroll-mt-20 flex-col gap-3">
                <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
                  <section.icon className="size-5 text-muted-foreground" aria-hidden />
                  {section.title}
                  <span className="text-sm font-normal text-muted-foreground">({data[section.key].length})</span>
                </h2>
                <StaffBookingTable rows={data[section.key]} empty={section.empty} showDate={false} />
              </section>
            ))}
          </div>
        )}
      </QueryState>
    </div>
  )
}

function CapacityTile({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-heading text-2xl font-semibold">{value}</p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}
