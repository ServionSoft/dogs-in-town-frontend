"use client"

import { DownloadIcon } from "lucide-react"

import { downloadCsv } from "@/components/reports/csv"
import { KpiTile, ReportSection, formatDelta } from "@/components/reports/kpi-tile"
import { ReportLineChart, serviceSeries, periodSeries, ReportBarChart } from "@/components/reports/report-charts"
import { DataTable } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { getReportRetention } from "@/lib/api/reports"
import { useReport } from "./report-context"

function rate(value: number) {
  return `${value.toFixed(1)}%`
}

export function RetentionReport() {
  const report = useReport("retention", getReportRetention)
  return (
    <div className="flex flex-col gap-6">
      <QueryState data={report.data} loading={report.loading} error={report.error} onRetry={report.reload}>
        {(data) => (
          <>
            <PageHeader
              title="Retention and frequency"
              description="A dog is retained when they attend the same service line again the following week."
              actions={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadCsv(
                      "top-dogs.csv",
                      ["Dog", "Owner", "Bookings", "Service"],
                      data.dogs.map((row) => [row.dogName, row.ownerName, row.bookings, row.service])
                    )
                  }
                >
                  <DownloadIcon data-icon="inline-start" />
                  Export CSV
                </Button>
              }
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <KpiTile
                label="Bookings per dog"
                value={String(data.frequency)}
                previous={data.previousFrequency == null ? null : String(data.previousFrequency)}
                delta={formatDelta(data.frequency, data.previousFrequency)}
              />
            </div>
            <ReportSection title="Retention by service over time">
              <ReportLineChart
                data={data.series}
                series={serviceSeries(data.byLine, data.compare, (line) => line, (line) => `previous_${line}`)}
                format={rate}
              />
            </ReportSection>
            <ReportSection title="Retention by service">
              <ReportBarChart data={data.byLine} series={periodSeries(data.compare, "rate", "previousRate")} format={rate} />
            </ReportSection>
            <DataTable
              rows={data.dogs}
              rowKey={(row) => row.id}
              columns={[
                { key: "dog", header: "Dog", cell: (row) => row.dogName },
                { key: "owner", header: "Owner", cell: (row) => row.ownerName },
                { key: "bookings", header: "Bookings", cell: (row) => row.bookings },
                { key: "service", header: "Top service", cell: (row) => row.service },
              ]}
            />
          </>
        )}
      </QueryState>
    </div>
  )
}
