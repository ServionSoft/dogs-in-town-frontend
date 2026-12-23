import { postReport, type ReportQueryInput } from "@/lib/api/report-query"

export type ReportDeposits = {
  compare: boolean
  series: {
    label: string
    depositsCents: number
    balancesCents: number
    previousDepositsCents: number | null
    previousBalancesCents: number | null
  }[]
  bySite: {
    siteId: string
    name: string
    depositsCents: number
    balancesCents: number
    outstandingCents: number
    previousDepositsCents: number | null
    previousBalancesCents: number | null
    previousOutstandingCents: number | null
  }[]
  totals: {
    depositsCents: number
    balancesCents: number
    outstandingCents: number
    previousDepositsCents: number | null
    previousBalancesCents: number | null
    previousOutstandingCents: number | null
  }
}

export function getReportDeposits(input: ReportQueryInput) {
  return postReport<ReportDeposits>("/api/v1/reports/deposits", input)
}
