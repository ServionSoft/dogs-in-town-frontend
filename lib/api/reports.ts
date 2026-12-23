import { apiSend } from "@/lib/api/http"
import type { DailyMetric, Id, IsoDate, ServiceLine } from "@/lib/types"
import { postReport, type ReportQueryInput } from "@/lib/api/report-query"

export type MetricsFilters = {
  siteIds?: Id[]
  serviceLines?: ServiceLine[]
  from: IsoDate
  to: IsoDate
}

export function getDailyMetrics(filters: MetricsFilters) {
  return apiSend<DailyMetric[]>("/api/v1/reports/daily", "POST", filters)
}

export { getReportFilters, setManagerReportScope, type ReportQueryInput } from "@/lib/api/report-query"
export { getReportOverview, getReportNoShows } from "@/lib/api/report-metrics"
export { getReportDeposits } from "@/lib/api/report-deposits"
export { getReportLapsed, getReportInactivePackages, getReportMemberships, notifyLapsedClient } from "@/lib/api/report-tables"
export { getReportRetention, getReportIntro } from "@/lib/api/report-activity"
export { postReport }
