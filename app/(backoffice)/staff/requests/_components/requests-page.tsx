"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { SourceBadge } from "@/app/(backoffice)/staff/_components/staff-booking-table"
import { DataTable, type Column } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { useApi } from "@/hooks/use-api"
import { useSession } from "@/hooks/use-session"
import { errorMessage } from "@/lib/api/errors"
import { confirmStaffBooking, declineStaffBooking, listStaffRequests, type StaffRequest } from "@/lib/api/staff-bookings"
import { formatDateTime } from "@/lib/format"

export function RequestsPage() {
  const { session } = useSession()
  const siteId = session?.activeSiteId ?? null
  const requests = useApi(siteId ? `staff-requests:${siteId}` : null, listStaffRequests)
  const router = useRouter()
  const [pendingId, setPendingId] = useState<string | null>(null)

  async function run(id: string, action: "confirm" | "decline") {
    setPendingId(id)
    try {
      if (action === "confirm") {
        const result = await confirmStaffBooking(id)
        toast.success(result.emailStatus === "accepted" ? "Confirmed. Client emailed." : "Confirmed. In-app notice recorded; email was not sent.")
      } else {
        const result = await declineStaffBooking(id)
        toast.success(
          result.walletRestoredCents
            ? "Request declined. Wallet credit was restored."
            : "Request declined. No card payment had been taken."
        )
      }
      requests.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPendingId(null)
    }
  }

  const columns: Column<StaffRequest>[] = [
    { key: "when", header: "When", cell: (row) => formatDateTime(row.startAt) },
    {
      key: "who",
      header: "Dog",
      cell: (row) => (
        <span className="flex flex-col gap-1">
          <span className="font-medium">{row.dogName}</span>
          <span className="text-muted-foreground">{row.clientName}</span>
          {row.weightLabel ? <span className="text-muted-foreground">{row.weightLabel}</span> : null}
          <SourceBadge source={row.source} />
        </span>
      ),
    },
    { key: "service", header: "Service", cell: (row) => row.categoryName },
    {
      key: "answers",
      header: "Size and coat",
      cell: (row) =>
        row.answers.length === 0 ? (
          "—"
        ) : (
          <span className="flex flex-col gap-1">
            {row.answers.map((answer) => (
              <span key={answer.label}>
                <span className="text-muted-foreground">{answer.label}: </span>
                {answer.value}
              </span>
            ))}
          </span>
        ),
    },
    {
      key: "actions",
      header: "",
      cell: (row) => (
        <span className="flex justify-end gap-2">
          <Button
            size="sm"
            disabled={pendingId === row.id}
            onClick={(event) => {
              event.stopPropagation()
              void run(row.id, "confirm")
            }}
          >
            Confirm
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={pendingId === row.id}
            onClick={(event) => {
              event.stopPropagation()
              void run(row.id, "decline")
            }}
          >
            Decline
          </Button>
        </span>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Requests" description="Grooming, boarding and pawty requests waiting for a yes or no." />
      <QueryState data={requests.data} loading={requests.loading} error={requests.error} onRetry={requests.reload}>
        {(rows) => (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(row) => row.id}
            empty="No requests waiting."
            onRowClick={(row) => router.push(`/staff/bookings/${row.id}`)}
          />
        )}
      </QueryState>
    </div>
  )
}
