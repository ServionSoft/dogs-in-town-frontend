"use client"

import { useRouter } from "next/navigation"

import { DataTable, type Column } from "@/components/shared/data-table"
import { Money } from "@/components/shared/money"
import { StatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import type { StaffBookingRow } from "@/lib/api/staff-bookings"
import { formatDateTime, formatTime } from "@/lib/format"
import { BOOKING_STATUS } from "@/lib/status"
import type { BookingSource } from "@/lib/types"

const SOURCE_LABEL: Partial<Record<BookingSource, string>> = {
  acuity_walk_in: "Source: Acuity walk-in",
  acuity_phone: "Source: Acuity phone",
}

export function SourceBadge({ source }: { source: BookingSource }) {
  const label = SOURCE_LABEL[source]
  if (!label) return null
  return <Badge variant="outline">{label}</Badge>
}

export function StaffBookingTable({
  rows,
  empty,
  showDate = true,
}: {
  rows: StaffBookingRow[]
  empty: string
  showDate?: boolean
}) {
  const router = useRouter()
  const columns: Column<StaffBookingRow>[] = [
    {
      key: "when",
      header: "When",
      cell: (row) => (showDate ? formatDateTime(row.startAt) : formatTime(row.startAt)),
    },
    {
      key: "who",
      header: "Dog",
      cell: (row) => (
        <span className="flex flex-col gap-1">
          <span className="font-medium">{row.dogName}</span>
          <span className="text-muted-foreground">{row.clientName}</span>
          <SourceBadge source={row.source} />
        </span>
      ),
    },
    { key: "service", header: "Service", cell: (row) => row.categoryName },
    {
      key: "status",
      header: "Status",
      cell: (row) => <StatusBadge status={row.status} map={BOOKING_STATUS} />,
    },
    {
      key: "balance",
      header: "Balance",
      className: "text-right",
      cell: (row) => <Money cents={row.outstandingCents} />,
    },
  ]
  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(row) => row.id}
      empty={empty}
      onRowClick={(row) => router.push(`/staff/bookings/${row.id}`)}
    />
  )
}
