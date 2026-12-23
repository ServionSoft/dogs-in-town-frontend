import { z } from "zod"

import { apiGet, apiSend } from "@/lib/api/http"
import { addDays } from "@/lib/dates"
import type { Id, IsoDate, ServiceLine } from "@/lib/types"

const LINES = ["intro", "playcare", "adventures", "grooming", "boarding", "pawties", "puppy_yoga"] as const

export const reportQuerySchema = z
  .object({
    siteIds: z.array(z.string()).optional(),
    serviceLines: z.array(z.enum(LINES)).optional(),
    from: z.iso.date(),
    to: z.iso.date(),
    compare: z.boolean().optional(),
  })
  .refine((data) => data.from <= data.to, "The start date must be on or before the end date.")

export type ReportQueryInput = z.input<typeof reportQuerySchema>

export type ReportWindow = {
  siteIds: Id[]
  serviceLines: ServiceLine[] | undefined
  from: IsoDate
  to: IsoDate
  compare: boolean
  previousFrom: IsoDate
  previousTo: IsoDate
}

export async function allowedReportSites() {
  const filters = await getReportFilters()
  return filters.sites
}

export function setManagerReportScope(allSites: boolean) {
  return apiSend<{ allSites: boolean }>("/api/v1/reports/scope", "POST", { allSites })
}

export function getReportFilters() {
  return apiGet<{
    sites: { id: Id; name: string }[]
    serviceLines: { id: ServiceLine; label: string }[]
    managerScope: "all" | "assigned" | null
    refreshedAt: string
  }>("/api/v1/reports/filters")
}

export function postReport<T>(path: string, input: ReportQueryInput) {
  return apiSend<T>(path, "POST", input)
}

export function daysBetween(from: IsoDate, to: IsoDate) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}

export function addReportDays(date: IsoDate, days: number) {
  return addDays(date, days)
}
