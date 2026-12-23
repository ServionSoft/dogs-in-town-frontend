"use client"

import { useState } from "react"

import { StaffBookingTable } from "@/app/(backoffice)/staff/_components/staff-booking-table"
import { LabelledField } from "@/components/backoffice/labelled-field"
import { OptionSelect } from "@/components/backoffice/option-select"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useApi } from "@/hooks/use-api"
import { useSession } from "@/hooks/use-session"
import { listCategories } from "@/lib/api/catalogue"
import { listStaffBookings, type StaffBookingRow } from "@/lib/api/staff-bookings"
import { addDays } from "@/lib/dates"
import { formatDateLong, todaySydney, toSydneyDate } from "@/lib/format"

export function StaffBookingsPage() {
  const { session } = useSession()
  const siteId = session?.activeSiteId ?? null
  const [date, setDate] = useState(todaySydney)
  const [mode, setMode] = useState<"day" | "week">("day")
  const [categoryId, setCategoryId] = useState("all")
  const categories = useApi(siteId ? `staff-services:${siteId}` : null, () => listCategories({ siteId: siteId ?? undefined }))
  const to = mode === "week" ? addDays(date, 6) : date
  const bookings = useApi(siteId && date ? `staff-bookings:${siteId}:${date}:${mode}:${categoryId}` : null, () =>
    listStaffBookings({ from: date, to, categoryId: categoryId === "all" ? undefined : categoryId, siteId: siteId ?? undefined })
  )
  const serviceItems = [
    { value: "all", label: "All services" },
    ...(categories.data ?? []).map((category) => ({ value: category.id, label: category.name })),
  ]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Bookings" description="A read-only view of this site's calendar." />
      <div className="flex flex-wrap items-end gap-4 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <Tabs
          value={mode}
          onValueChange={(value) => {
            if (value === "day" || value === "week") setMode(value)
          }}
        >
          <TabsList>
            <TabsTrigger value="day">Day</TabsTrigger>
            <TabsTrigger value="week">Week</TabsTrigger>
          </TabsList>
        </Tabs>
        <LabelledField id="bookings-date" label={mode === "week" ? "Week starting" : "Date"} className="w-44">
          <Input id="bookings-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </LabelledField>
        <LabelledField id="bookings-service" label="Service" className="w-56">
          <OptionSelect id="bookings-service" items={serviceItems} value={categoryId} onChange={setCategoryId} />
        </LabelledField>
      </div>
      <QueryState data={bookings.data} loading={bookings.loading} error={bookings.error} onRetry={bookings.reload}>
        {(rows) =>
          mode === "day" ? (
            <StaffBookingTable rows={rows} empty="Nothing booked." showDate={false} />
          ) : (
            <WeekList rows={rows} />
          )
        }
      </QueryState>
    </div>
  )
}

function WeekList({ rows }: { rows: StaffBookingRow[] }) {
  const groups: { date: string; rows: typeof rows }[] = []
  for (const row of rows) {
    const day = toSydneyDate(row.startAt)
    const last = groups[groups.length - 1]
    if (last?.date === day) last.rows.push(row)
    else groups.push({ date: day, rows: [row] })
  }
  if (groups.length === 0) return <p className="text-sm text-muted-foreground">Nothing booked this week.</p>
  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <section key={group.date} className="flex flex-col gap-3">
          <h2 className="font-heading text-lg font-semibold">
            {formatDateLong(group.date)}
            <span className="ml-2 text-sm font-normal text-muted-foreground">({group.rows.length})</span>
          </h2>
          <StaffBookingTable rows={group.rows} empty="Nothing booked." showDate={false} />
        </section>
      ))}
    </div>
  )
}
