"use client"

import { ScissorsIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { LabelledField } from "@/components/backoffice/labelled-field"
import { DataTable, type Column } from "@/components/shared/data-table"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Input } from "@/components/ui/input"
import { useApi } from "@/hooks/use-api"
import { useSession } from "@/hooks/use-session"
import { getGroomingDay, type GroomRow } from "@/lib/api/grooming"
import { formatTime, todaySydney } from "@/lib/format"
import { BOOKING_STATUS } from "@/lib/status"

const COLUMNS: Column<GroomRow>[] = [
  { key: "when", header: "Time", cell: (row) => formatTime(row.startAt) },
  {
    key: "dog",
    header: "Dog",
    cell: (row) => (
      <span className="flex flex-col">
        <span className="font-medium">{row.dogName}</span>
        <span className="text-muted-foreground">{row.clientName}</span>
        {row.weightLabel ? <span className="text-muted-foreground">{row.weightLabel}</span> : null}
      </span>
    ),
  },
  { key: "ref", header: "Reference", cell: (row) => row.reference },
  { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} map={BOOKING_STATUS} /> },
]

export function GroomingPage() {
  const { session } = useSession()
  const router = useRouter()
  const [date, setDate] = useState(todaySydney)
  const siteId = session?.activeSiteId ?? null
  const day = useApi(siteId && date ? `groom:${siteId}:${date}` : null, () => getGroomingDay(date))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Grooming"
        description="Today's grooms, tidy-ups, washes and nail appointments."
        actions={
          <LabelledField id="grooming-date" label="Date" className="w-44">
            <Input id="grooming-date" type="date" className="bg-card" value={date} onChange={(event) => setDate(event.target.value)} />
          </LabelledField>
        }
      />
      <QueryState data={day.data} loading={day.loading} error={day.error} onRetry={day.reload}>
        {(data) =>
          data.groups.length === 0 ? (
            <EmptyState icon={ScissorsIcon} title="No grooms on this day" description="Pick another date to see the schedule." />
          ) : (
            <div className="flex flex-col gap-8">
              {data.groups.map((group) => (
                <section key={group.categoryName} className="flex flex-col gap-3">
                  <h2 className="font-heading text-lg font-semibold">
                    {group.categoryName}
                    <span className="ml-2 text-sm font-normal text-muted-foreground">({group.rows.length})</span>
                  </h2>
                  <DataTable
                    columns={COLUMNS}
                    rows={group.rows}
                    rowKey={(row) => row.id}
                    onRowClick={(row) => router.push(`/staff/grooming/${row.id}`)}
                  />
                </section>
              ))}
            </div>
          )
        }
      </QueryState>
    </div>
  )
}
