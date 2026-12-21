"use client"

import { DownloadIcon } from "lucide-react"

import { downloadCsv } from "@/components/reports/csv"
import { DataTable } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { getReportInactivePackages } from "@/lib/api/reports"
import { formatDate } from "@/lib/format"
import { useReport } from "./report-context"

export function InactivePackagesReport() {
  const report = useReport("inactive-packages", getReportInactivePackages)
  return (
    <div className="flex flex-col gap-6">
      <QueryState data={report.data} loading={report.loading} error={report.error} onRetry={report.reload}>
        {(data) => (
          <>
            <PageHeader
              title="Inactive packages"
              description="Active passes with sessions left and no covered visit in the selected dates."
              actions={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadCsv(
                      "inactive-packages.csv",
                      ["Package", "Dogs", "Owner", "Last visit", "Weeks", "Sessions left", "Expires"],
                      data.rows.map((row) => [row.packageName, row.dogNames, row.ownerName, row.lastVisit, row.weeksSince, row.sessionsRemaining, row.expiresAt])
                    )
                  }
                >
                  <DownloadIcon data-icon="inline-start" />
                  Export CSV
                </Button>
              }
            />
            <DataTable
              rows={data.rows}
              rowKey={(row) => row.id}
              columns={[
                { key: "package", header: "Package", cell: (row) => row.packageName },
                { key: "dogs", header: "Dogs", cell: (row) => row.dogNames },
                { key: "owner", header: "Owner", cell: (row) => row.ownerName },
                { key: "visit", header: "Last visit", cell: (row) => (row.lastVisit ? formatDate(row.lastVisit) : "None") },
                { key: "weeks", header: "Weeks", cell: (row) => row.weeksSince },
                { key: "left", header: "Sessions left", cell: (row) => row.sessionsRemaining },
                { key: "expires", header: "Expires", cell: (row) => formatDate(row.expiresAt) },
              ]}
            />
          </>
        )}
      </QueryState>
    </div>
  )
}
