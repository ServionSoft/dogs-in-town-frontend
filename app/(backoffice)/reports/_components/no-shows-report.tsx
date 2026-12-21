"use client"

import { DownloadIcon } from "lucide-react"

import { downloadCsv } from "@/components/reports/csv"
import { ReportSection } from "@/components/reports/kpi-tile"
import { periodSeries, ReportBarChart, ReportLineChart, serviceSeries } from "@/components/reports/report-charts"
import { DataTable } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { getReportNoShows } from "@/lib/api/reports"
import { useReport } from "./report-context"

function rate(value: number) {
  return `${value.toFixed(1)}%`
}

export function NoShowsReport() {
  const report = useReport("no-shows", getReportNoShows)
  return (
    <div className="flex flex-col gap-6">
      <QueryState data={report.data} loading={report.loading} error={report.error} onRetry={report.reload}>
        {(data) => (
          <>
            <PageHeader
              title="No-shows and cancellations"
              description="No-show and cancellation rates from the daily totals."
              actions={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadCsv(
                      "no-shows.csv",
                      ["Service", "No-show rate", "Previous no-show rate", "Cancellation rate", "Previous cancellation rate"],
                      data.byLine.map((row) => [row.label, row.rate, row.previousRate, row.cancellationRate, row.previousCancellationRate])
                    )
                  }
                >
                  <DownloadIcon data-icon="inline-start" />
                  Export CSV
                </Button>
              }
            />
            <ReportSection title="No-show rate by service over time">
              <ReportLineChart
                data={data.series}
                series={serviceSeries(data.lines, data.compare, (line) => `noShow_${line}`, (line) => `previousNoShow_${line}`)}
                format={rate}
              />
            </ReportSection>
            <ReportSection title="Cancellation rate by service over time">
              <ReportLineChart
                data={data.series}
                series={serviceSeries(data.lines, data.compare, (line) => `cancel_${line}`, (line) => `previousCancel_${line}`)}
                format={rate}
              />
            </ReportSection>
            <ReportSection title="Rate by service">
              <ReportBarChart data={data.byLine} series={periodSeries(data.compare, "rate", "previousRate")} format={rate} />
            </ReportSection>
            <DataTable
              rows={data.byLine}
              rowKey={(row) => row.line}
              columns={[
                { key: "service", header: "Service", cell: (row) => row.label },
                { key: "rate", header: "No-show rate", cell: (row) => rate(row.rate) },
                { key: "previous", header: "Previous no-shows", cell: (row) => (row.previousRate == null ? "—" : rate(row.previousRate)) },
                { key: "cancel", header: "Cancellation rate", cell: (row) => rate(row.cancellationRate) },
                {
                  key: "previousCancel",
                  header: "Previous cancellations",
                  cell: (row) => (row.previousCancellationRate == null ? "—" : rate(row.previousCancellationRate)),
                },
              ]}
            />
          </>
        )}
      </QueryState>
    </div>
  )
}
