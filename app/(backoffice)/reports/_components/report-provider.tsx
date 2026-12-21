"use client"

import { useCallback, useMemo, useState, type ReactNode } from "react"

import { useApi } from "@/hooks/use-api"
import { getReportFilters, setManagerReportScope, type ReportQueryInput } from "@/lib/api/reports"
import { addDays } from "@/lib/dates"
import { todaySydney } from "@/lib/format"
import type { ServiceLine } from "@/lib/types"
import { ReportContext, type ReportState } from "./report-context"
import { ReportFilters } from "./report-filters"
import { ReportNav } from "./report-nav"

export function ReportProvider({ children }: { children: ReactNode }) {
  const [scopeToken, setScopeToken] = useState(0)
  const filters = useApi(`report-filters:${scopeToken}`, getReportFilters)
  const [from, setFrom] = useState(() => addDays(todaySydney(), -83))
  const [to, setTo] = useState(todaySydney)
  const [compare, setCompare] = useState(true)
  const [siteIds, setSiteIds] = useState<string[] | null>(null)
  const [serviceLines, setServiceLines] = useState<ServiceLine[] | null>(null)
  const setScope = useCallback(async (allSites: boolean) => {
    await setManagerReportScope(allSites)
    setSiteIds(null)
    setScopeToken((token) => token + 1)
  }, [])
  const input = useMemo<ReportQueryInput>(
    () => ({
      from,
      to,
      compare,
      ...(siteIds ? { siteIds } : {}),
      ...(serviceLines ? { serviceLines } : {}),
    }),
    [from, to, compare, siteIds, serviceLines]
  )
  const value = useMemo<ReportState>(
    () => ({
      input,
      siteIds,
      serviceLines,
      filters,
      setFrom,
      setTo,
      setCompare,
      setScope,
      scopeToken,
      toggleSite: (id, all) =>
        setSiteIds((current) => {
          const base = current ?? all
          return base.includes(id) ? base.filter((item) => item !== id) : [...base, id]
        }),
      toggleLine: (id, all) =>
        setServiceLines((current) => {
          const base = current ?? all
          return base.includes(id) ? base.filter((item) => item !== id) : [...base, id]
        }),
    }),
    [input, siteIds, serviceLines, filters, setScope, scopeToken]
  )
  return (
    <ReportContext.Provider value={value}>
      <div className="flex flex-col gap-6">
        <ReportNav />
        <ReportFilters />
        {children}
      </div>
    </ReportContext.Provider>
  )
}
