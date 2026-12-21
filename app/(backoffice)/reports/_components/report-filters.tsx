"use client"

import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { QueryState } from "@/components/shared/query-state"
import { errorMessage } from "@/lib/api/errors"
import { addDays } from "@/lib/dates"
import { formatDateTime, todaySydney } from "@/lib/format"
import { toast } from "sonner"
import { useReportQuery } from "./report-context"

function mondayOf(iso: string) {
  const day = new Date(`${iso}T12:00:00Z`).getUTCDay()
  return addDays(iso, day === 0 ? -6 : 1 - day)
}

export function ReportFilters() {
  const report = useReportQuery()
  return (
    <QueryState data={report.filters.data} loading={report.filters.loading} error={report.filters.error} onRetry={report.filters.reload}>
      {(filters) => (
        <div className="flex flex-col gap-4 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => { const today = todaySydney(); report.setFrom(today); report.setTo(today) }}>Today</Button>
              <Button size="sm" variant="outline" onClick={() => { const today = todaySydney(); report.setFrom(mondayOf(today)); report.setTo(today) }}>This week</Button>
              <Button size="sm" variant="outline" onClick={() => { const today = todaySydney(); report.setFrom(`${today.slice(0, 8)}01`); report.setTo(today) }}>This month</Button>
            </div>
            <label className="flex flex-col gap-1 text-sm">
              From
              <Input type="date" value={report.input.from} onChange={(event) => event.target.value && report.setFrom(event.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              To
              <Input type="date" value={report.input.to} onChange={(event) => event.target.value && report.setTo(event.target.value)} />
            </label>
            <div className="flex items-center gap-2 pb-2">
              <Switch checked={report.input.compare !== false} onCheckedChange={(checked) => report.setCompare(checked === true)} />
              <Label>Compare previous period</Label>
            </div>
            {filters.managerScope != null ? (
              <div className="flex items-center gap-2 pb-2">
                <Switch
                  checked={filters.managerScope === "all"}
                  onCheckedChange={(checked) => {
                    void report.setScope(checked === true).catch((error: unknown) => toast.error(errorMessage(error)))
                  }}
                />
                <Label>All sites for managers</Label>
              </div>
            ) : null}
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">Sites</legend>
            <div className="flex flex-wrap gap-3">
              {filters.sites.map((site) => (
                <label key={site.id} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={report.siteIds === null || report.siteIds.includes(site.id)}
                    onCheckedChange={() => report.toggleSite(site.id, filters.sites.map((item) => item.id))}
                  />
                  {site.name}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">Service lines</legend>
            <div className="flex flex-wrap gap-3">
              {filters.serviceLines.map((line) => (
                <label key={line.id} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={report.serviceLines === null || report.serviceLines.includes(line.id)}
                    onCheckedChange={() => report.toggleLine(line.id, filters.serviceLines.map((item) => item.id))}
                  />
                  {line.label}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="text-xs text-muted-foreground">Last refreshed {formatDateTime(filters.refreshedAt)}</p>
        </div>
      )}
    </QueryState>
  )
}
