"use client"

import { DownloadIcon } from "lucide-react"

import { downloadCsv } from "@/components/reports/csv"
import { HeatMap } from "@/components/reports/heat-map"
import { KpiTile, ReportSection, formatDelta } from "@/components/reports/kpi-tile"
import { periodSeries, ReportBarChart, ReportLineChart } from "@/components/reports/report-charts"
import { DataTable } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { getReportOverview } from "@/lib/api/reports"
import { formatMoney } from "@/lib/format"
import { useReport } from "./report-context"

function daysLabel(value: number | null) {
  if (value == null) return "None"
  return `${Math.round(value * 10) / 10} days`
}

export function OverviewReport() {
  const report = useReport("overview", getReportOverview)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Reports" description="Bookings, revenue, lead time and peak hours for the selected sites and services." />
      <QueryState data={report.data} loading={report.loading} error={report.error} onRetry={report.reload}>
        {(data) => {
          const previous = data.previous
          return (
            <div className="flex flex-col gap-6">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <KpiTile label="Bookings" value={String(data.current.bookings)} previous={previous ? String(previous.bookings) : null} delta={formatDelta(data.current.bookings, previous?.bookings)} />
                <KpiTile label="Dogs" value={String(data.current.dogs)} previous={previous ? String(previous.dogs) : null} delta={formatDelta(data.current.dogs, previous?.dogs)} />
                <KpiTile label="Revenue" value={formatMoney(data.current.revenueCents)} previous={previous ? formatMoney(previous.revenueCents) : null} delta={formatDelta(data.current.revenueCents, previous?.revenueCents)} />
                <KpiTile label="Average booking" value={formatMoney(data.current.averageCents)} previous={previous ? formatMoney(previous.averageCents) : null} delta={formatDelta(data.current.averageCents, previous?.averageCents)} />
                <KpiTile
                  label="No-show rate"
                  value={`${(data.current.noShowRate * 100).toFixed(1)}%`}
                  previous={previous ? `${(previous.noShowRate * 100).toFixed(1)}%` : null}
                  delta={formatDelta(data.current.noShowRate * 100, previous ? previous.noShowRate * 100 : null, "points")}
                />
                <KpiTile
                  label="Lead time"
                  value={daysLabel(data.leadTimeDays)}
                  previous={data.compare ? daysLabel(data.previousLeadTimeDays) : null}
                  delta={data.leadTimeDays == null ? null : formatDelta(data.leadTimeDays, data.previousLeadTimeDays)}
                />
              </div>
              <ReportSection title="Bookings over time" description={data.bucket === "week" ? "Weekly totals." : "Daily totals."}>
                <ReportLineChart data={data.series} series={periodSeries(data.compare, "bookings", "previousBookings")} />
              </ReportSection>
              <div className="grid gap-6 xl:grid-cols-2">
                <ReportSection title="New and returning dogs">
                  <ReportBarChart data={data.mix} series={periodSeries(data.compare, "current", "previous")} />
                </ReportSection>
                <ReportSection
                  title="Top add-ons"
                  description="Counted on bookings that start in the selected dates."
                >
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        downloadCsv(
                          "top-add-ons.csv",
                          ["Add-on", "Count", "Previous"],
                          data.addOns.map((row) => [row.name, row.count, row.previousCount])
                        )
                      }
                    >
                      <DownloadIcon data-icon="inline-start" />
                      Export CSV
                    </Button>
                  </div>
                  <DataTable
                    rows={data.addOns}
                    rowKey={(row) => row.name}
                    columns={[
                      { key: "name", header: "Add-on", cell: (row) => row.name },
                      { key: "count", header: "Count", cell: (row) => row.count },
                      { key: "previous", header: "Previous", cell: (row) => row.previousCount ?? "—" },
                    ]}
                  />
                </ReportSection>
              </div>
              <ReportSection title="Peak times" description="Start time of bookings in the selected dates.">
                <div className="grid gap-6 lg:grid-cols-2">
                  <HeatMap title="This period" cells={data.peak} />
                  {data.compare ? <HeatMap title="Previous period" cells={data.previousPeak} /> : null}
                </div>
              </ReportSection>
            </div>
          )
        }}
      </QueryState>
    </div>
  )
}
