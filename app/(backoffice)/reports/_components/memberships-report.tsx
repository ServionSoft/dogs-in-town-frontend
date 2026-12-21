"use client"

import { DownloadIcon } from "lucide-react"

import { downloadCsv } from "@/components/reports/csv"
import { ReportSection } from "@/components/reports/kpi-tile"
import { periodSeries, ReportBarChart } from "@/components/reports/report-charts"
import { DataTable } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { getReportMemberships } from "@/lib/api/reports"
import { formatDate } from "@/lib/format"
import { useReport } from "./report-context"

export function MembershipsReport() {
  const report = useReport("memberships", getReportMemberships)
  return (
    <div className="flex flex-col gap-6">
      <QueryState data={report.data} loading={report.loading} error={report.error} onRetry={report.reload}>
        {(data) => (
          <>
            <PageHeader
              title="Membership health"
              description="The chart counts memberships that started in each period. The table is everyone who had joined by the end date. Memberships are playcare."
              actions={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadCsv(
                      "memberships.csv",
                      ["Client", "Dogs", "Plan", "Status", "Joined", "Next charge"],
                      data.rows.map((row) => [row.clientName, row.dogNames, row.planName, row.status, row.joinedAt, row.nextChargeAt])
                    )
                  }
                >
                  <DownloadIcon data-icon="inline-start" />
                  Export CSV
                </Button>
              }
            />
            <ReportSection title="Started in this period">
              <ReportBarChart data={data.byStatus} series={periodSeries(data.compare, "joined", "previousJoined")} />
            </ReportSection>
            <DataTable
              rows={data.rows}
              rowKey={(row) => row.id}
              columns={[
                { key: "client", header: "Client", cell: (row) => row.clientName },
                { key: "dogs", header: "Dogs", cell: (row) => row.dogNames },
                { key: "plan", header: "Plan", cell: (row) => row.planName },
                { key: "status", header: "Status", cell: (row) => row.status },
                { key: "joined", header: "Joined", cell: (row) => formatDate(row.joinedAt) },
                { key: "charge", header: "Next charge", cell: (row) => (row.nextChargeAt ? formatDate(row.nextChargeAt) : "None") },
              ]}
            />
          </>
        )}
      </QueryState>
    </div>
  )
}
