"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useApi } from "@/hooks/use-api"
import { listJobHistory, listJobs, runJob } from "@/lib/api/admin-platform"
import { errorMessage } from "@/lib/api/errors"
import { formatDateTime } from "@/lib/format"

export function JobsPage() {
  const jobs = useApi("admin-jobs", listJobs)
  const [selected, setSelected] = useState<string | null>(null)
  const history = useApi(selected ? `admin-job-history:${selected}` : null, () => listJobHistory(selected!))

  async function run(name: string) {
    try {
      await runJob(name)
      toast.success(`${name} finished`)
      jobs.reload()
      if (selected === name) history.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Background jobs" description="Registered jobs, last result and manual runs. Membership charges stay pending until Stripe is connected." />
      <QueryState data={jobs.data} loading={jobs.loading} error={jobs.error} onRetry={jobs.reload}>
        {(rows) => (
          <AdminSection title="Registered jobs" contentClassName="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Job</TableHead>
                  <TableHead>Last run</TableHead>
                  <TableHead>Last result</TableHead>
                  <TableHead className="pr-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.name}>
                    <TableCell className="pl-4">
                      <div className="flex flex-col">
                        <span>{row.name}</span>
                        <span className="text-xs text-muted-foreground">{row.description}</span>
                      </div>
                    </TableCell>
                    <TableCell>{row.lastRunAt ? formatDateTime(row.lastRunAt) : "Never"}</TableCell>
                    <TableCell>{row.running ? "Running" : row.lastError ? row.lastError : row.lastSuccessAt ? "Succeeded" : "Unknown"}</TableCell>
                    <TableCell className="pr-4 text-right">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => setSelected(row.name)}>History</Button>
                        <Button size="sm" disabled={row.running} onClick={() => void run(row.name)}>Run</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </AdminSection>
        )}
      </QueryState>
      {selected ? (
        <QueryState data={history.data} loading={history.loading} error={history.error} onRetry={history.reload}>
          {(rows) => (
            <AdminSection title={`${selected} history`} contentClassName="px-0">
              {rows.length === 0 ? <p className="px-4 text-sm text-muted-foreground">No execution history yet.</p> : (
                <Table>
                  <TableHeader><TableRow><TableHead className="pl-4">Started</TableHead><TableHead>Status</TableHead><TableHead>Trigger</TableHead><TableHead className="pr-4">Duration</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {rows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="pl-4">{formatDateTime(row.startedAt)}</TableCell>
                        <TableCell>{row.status}{row.errorSummary ? ` · ${row.errorSummary}` : ""}</TableCell>
                        <TableCell>{row.trigger}</TableCell>
                        <TableCell className="pr-4">{row.durationMs ?? "—"} ms</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </AdminSection>
          )}
        </QueryState>
      ) : null}
    </div>
  )
}
