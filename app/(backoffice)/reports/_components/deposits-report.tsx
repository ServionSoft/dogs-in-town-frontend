"use client"

import { DownloadIcon } from "lucide-react"

import { downloadCsv } from "@/components/reports/csv"
import { KpiTile, ReportSection, formatDelta } from "@/components/reports/kpi-tile"
import { ReportLineChart } from "@/components/reports/report-charts"
import { DataTable } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { getReportDeposits } from "@/lib/api/reports"
import { formatMoney } from "@/lib/format"
import { useReport } from "./report-context"

export function DepositsReport() {
  const report = useReport("deposits", getReportDeposits)
  return (
    <div className="flex flex-col gap-6">
      <QueryState data={report.data} loading={report.loading} error={report.error} onRetry={report.reload}>
        {(data) => {
          const totals = data.totals
          const series = [
            { key: "depositsCents", label: "Deposits", color: "var(--chart-1)" },
            { key: "balancesCents", label: "Balances collected", color: "var(--chart-3)" },
            ...(data.compare
              ? [
                  { key: "previousDepositsCents", label: "Previous deposits", color: "var(--chart-2)" },
                  { key: "previousBalancesCents", label: "Previous balances", color: "var(--chart-4)" },
                ]
              : []),
          ]
          return (
            <>
              <PageHeader
                title="Deposits and balances"
                description="Deposits and balances come from the daily totals. Outstanding is the unpaid balance on bookings that start in the selected dates."
                actions={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      downloadCsv(
                        "deposits.csv",
                        ["Site", "Deposits", "Balances", "Outstanding", "Previous deposits", "Previous balances", "Previous outstanding"],
                        data.bySite.map((row) => [
                          row.name,
                          row.depositsCents,
                          row.balancesCents,
                          row.outstandingCents,
                          row.previousDepositsCents,
                          row.previousBalancesCents,
                          row.previousOutstandingCents,
                        ])
                      )
                    }
                  >
                    <DownloadIcon data-icon="inline-start" />
                    Export CSV
                  </Button>
                }
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <KpiTile label="Deposits taken" value={formatMoney(totals.depositsCents)} previous={totals.previousDepositsCents == null ? null : formatMoney(totals.previousDepositsCents)} delta={formatDelta(totals.depositsCents, totals.previousDepositsCents)} />
                <KpiTile label="Balances collected" value={formatMoney(totals.balancesCents)} previous={totals.previousBalancesCents == null ? null : formatMoney(totals.previousBalancesCents)} delta={formatDelta(totals.balancesCents, totals.previousBalancesCents)} />
                <KpiTile label="Outstanding" value={formatMoney(totals.outstandingCents)} previous={totals.previousOutstandingCents == null ? null : formatMoney(totals.previousOutstandingCents)} delta={formatDelta(totals.outstandingCents, totals.previousOutstandingCents)} />
              </div>
              <ReportSection title="Deposits and balances over time">
                <ReportLineChart data={data.series} series={series} format={(value) => formatMoney(value)} />
              </ReportSection>
              <DataTable
                rows={data.bySite}
                rowKey={(row) => row.siteId}
                columns={[
                  { key: "site", header: "Site", cell: (row) => row.name },
                  { key: "deposits", header: "Deposits", cell: (row) => formatMoney(row.depositsCents) },
                  { key: "balances", header: "Balances", cell: (row) => formatMoney(row.balancesCents) },
                  { key: "due", header: "Outstanding", cell: (row) => formatMoney(row.outstandingCents) },
                ]}
              />
            </>
          )
        }}
      </QueryState>
    </div>
  )
}
