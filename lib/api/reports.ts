import { request } from "@/lib/api/client"
import { allowedReportSites, presentMetric } from "@/lib/api/report-query"
import { getDb } from "@/lib/mock/db"
import type { Id, IsoDate, ServiceLine } from "@/lib/types"

export type MetricsFilters = {
  siteIds?: Id[]
  serviceLines?: ServiceLine[]
  from: IsoDate
  to: IsoDate
}

/** Front desk stays on assigned sites. Managers follow the OD-08 setting. */
export function getDailyMetrics(filters: MetricsFilters) {
  return request(() => {
    const allowed = allowedReportSites().map((site) => site.id)
    const requested = filters.siteIds?.length
      ? filters.siteIds.filter((siteId) => allowed.includes(siteId))
      : allowed
    return getDb()
      .dailyMetrics.filter(
        (metric) =>
          requested.includes(metric.siteId) &&
          metric.date >= filters.from &&
          metric.date <= filters.to &&
          (!filters.serviceLines?.length || filters.serviceLines.includes(metric.serviceLine))
      )
      .map(presentMetric)
  })
}

export { getReportFilters, setManagerReportScope, type ReportQueryInput } from "@/lib/api/report-query"
export { getReportOverview, getReportNoShows } from "@/lib/api/report-metrics"
export { getReportDeposits } from "@/lib/api/report-deposits"
export { getReportLapsed, getReportInactivePackages, getReportMemberships } from "@/lib/api/report-tables"
export { getReportRetention, getReportIntro } from "@/lib/api/report-activity"
