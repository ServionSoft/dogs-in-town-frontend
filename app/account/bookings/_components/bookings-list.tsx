"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { DataTable, type Column } from "@/components/shared/data-table"
import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useApi } from "@/hooks/use-api"
import { listMyBookings, type BookingListView, type BookingSummary } from "@/lib/api/bookings"
import { formatDateTime } from "@/lib/format"
import { BOOKING_STATUS } from "@/lib/status"

const VIEWS: { value: BookingListView; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "requests", label: "Requests" },
]

const COLUMNS: Column<BookingSummary>[] = [
  {
    key: "when",
    header: "When",
    cell: (booking) => formatDateTime(booking.startAt),
  },
  {
    key: "what",
    header: "Booking",
    cell: (booking) => (
      <span className="flex flex-col">
        <span className="font-medium">
          {booking.dogName}: {booking.categoryName}
        </span>
        <span className="text-muted-foreground">{booking.reference}</span>
      </span>
    ),
  },
  { key: "site", header: "Location", cell: (booking) => booking.siteName },
  {
    key: "status",
    header: "Status",
    cell: (booking) => <StatusBadge status={booking.status} map={BOOKING_STATUS} />,
  },
  {
    key: "balance",
    header: "Balance",
    className: "text-right",
    cell: (booking) => <Money cents={booking.outstandingCents} />,
  },
]

export function BookingsList() {
  const router = useRouter()
  const [view, setView] = useState<BookingListView>("upcoming")
  const [page, setPage] = useState(1)
  const bookings = useApi(`my-bookings:${view}:${page}`, () => listMyBookings(view, page))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Bookings" description="Upcoming visits, past visits and requests waiting on the team." />
      <Tabs
        value={view}
        onValueChange={(value) => {
          setView(value as BookingListView)
          setPage(1)
        }}
      >
        <TabsList>
          {VIEWS.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <QueryState data={bookings.data} loading={bookings.loading} error={bookings.error} onRetry={bookings.reload}>
        {(data) => (
          <DataTable
            columns={COLUMNS}
            rows={data.items}
            rowKey={(booking) => booking.id}
            onRowClick={(booking) => router.push(`/account/bookings/${booking.id}`)}
            empty={view === "requests" ? "No requests waiting." : view === "past" ? "No past bookings." : "No upcoming bookings."}
            pagination={{ page: data.page, pageSize: data.pageSize, total: data.total, onPageChange: setPage }}
          />
        )}
      </QueryState>
    </div>
  )
}
