"use client"

import { AdminSection } from "@/components/backoffice/admin-section"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useApi } from "@/hooks/use-api"
import { getSystemHealth } from "@/lib/api/admin-platform"
import { formatDateTime } from "@/lib/format"

export function HealthPage() {
  const health = useApi("admin-health", getSystemHealth)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="System health" description="Live checks for the API, database, storage, jobs, mail, queue and integrations." />
      <QueryState data={health.data} loading={health.loading} error={health.error} onRetry={health.reload}>
        {(data) => (
          <AdminSection title="Current status" description={`Checked ${formatDateTime(data.checkedAt)}`} contentClassName="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Component</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-4">Detail</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item) => (
                  <TableRow key={item.component}>
                    <TableCell className="pl-4">{item.component}</TableCell>
                    <TableCell>{item.status}</TableCell>
                    <TableCell className="pr-4">{item.detail}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </AdminSection>
        )}
      </QueryState>
    </div>
  )
}
