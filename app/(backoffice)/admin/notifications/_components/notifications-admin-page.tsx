"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useApi } from "@/hooks/use-api"
import { listNotificationDeliveries, retryDelivery, retryFailedDeliveries } from "@/lib/api/admin-platform"
import { errorMessage } from "@/lib/api/errors"
import { formatDateTime } from "@/lib/format"

export function NotificationsAdminPage() {
  const [status, setStatus] = useState("")
  const [page, setPage] = useState(1)
  const deliveries = useApi(`admin-deliveries:${status}:${page}`, () => listNotificationDeliveries({ status: status || undefined, page }))

  async function retry(id: string) {
    try {
      const result = await retryDelivery(id)
      toast.success(result.accepted ? "Provider accepted the retry." : "Retry was attempted and was not accepted.")
      deliveries.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  async function bulk() {
    if (!window.confirm("Retry up to 20 failed email deliveries? Accepted rows are not sent again.")) return
    try {
      const result = await retryFailedDeliveries()
      toast.success(`Retried ${result.attempted}. Provider accepted ${result.accepted}.`)
      deliveries.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Notifications" description="Delivery queue, failures and safe retries. Duplicate accepted mail is not resent." actions={<Button variant="outline" onClick={() => void bulk()}>Retry failed</Button>} />
      <AdminSection title="Filter">
        <select className="h-9 rounded-md border px-3 text-sm" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }} aria-label="Delivery status">
          <option value="">All statuses</option>
          {["queued", "accepted", "failed", "not_configured", "skipped"].map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
      </AdminSection>
      <QueryState data={deliveries.data} loading={deliveries.loading} error={deliveries.error} onRetry={deliveries.reload}>
        {(data) => (
          <AdminSection title="Delivery queue" description={`${data.total} rows`} contentClassName="px-0">
            {data.items.length === 0 ? <p className="px-4 text-sm text-muted-foreground">No deliveries match this filter.</p> : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">When</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Attempts</TableHead>
                    <TableHead>Failure</TableHead>
                    <TableHead className="pr-4 text-right">Retry</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="pl-4">{formatDateTime(row.createdAt)}</TableCell>
                      <TableCell>{row.status}</TableCell>
                      <TableCell>{row.category ?? row.channel}</TableCell>
                      <TableCell>{row.attempts}</TableCell>
                      <TableCell>{row.lastError ?? "—"}</TableCell>
                      <TableCell className="pr-4 text-right">
                        {row.channel === "email" && row.status !== "accepted" ? <Button size="sm" variant="outline" onClick={() => void retry(row.id)}>Retry</Button> : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <div className="flex justify-end gap-2 px-4 pb-4">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
              <Button variant="outline" disabled={page * data.pageSize >= data.total} onClick={() => setPage((value) => value + 1)}>Next</Button>
            </div>
          </AdminSection>
        )}
      </QueryState>
    </div>
  )
}
