"use client"

import { createContext, useContext } from "react"

import { useApi } from "@/hooks/use-api"
import type { ReportQueryInput } from "@/lib/api/reports"
import { getReportFilters } from "@/lib/api/reports"
import type { ServiceLine } from "@/lib/types"

export type ReportState = {
  input: ReportQueryInput
  siteIds: string[] | null
  serviceLines: ServiceLine[] | null
  filters: ReturnType<typeof useApi<Awaited<ReturnType<typeof getReportFilters>>>>
  setFrom: (value: string) => void
  setTo: (value: string) => void
  setCompare: (value: boolean) => void
  setScope: (allSites: boolean) => Promise<void>
  scopeToken: number
  toggleSite: (id: string, all: string[]) => void
  toggleLine: (id: ServiceLine, all: ServiceLine[]) => void
}

export const ReportContext = createContext<ReportState | null>(null)

export function useReportQuery() {
  const value = useContext(ReportContext)
  if (!value) throw new Error("Reports are only available inside the reports layout.")
  return value
}

export function useReport<T>(name: string, loader: (input: ReportQueryInput) => Promise<T>) {
  const { input, scopeToken } = useReportQuery()
  return useApi(`${name}:${scopeToken}:${JSON.stringify(input)}`, () => loader(input))
}
