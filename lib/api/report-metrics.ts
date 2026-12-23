import { postReport, type ReportQueryInput } from "@/lib/api/report-query"
import type { ServiceLine } from "@/lib/types"

export type ReportTotals = {
  bookings: number
  dogs: number
  newDogs: number
  returningDogs: number
  revenueCents: number
  averageCents: number
  noShows: number
  cancellations: number
  noShowRate: number
}

export type ReportOverview = {
  compare: boolean
  bucket: "day" | "week"
  current: ReportTotals
  previous: ReportTotals | null
  series: { label: string; bookings: number; previousBookings: number | null }[]
  mix: { label: string; current: number; previous: number | null }[]
  leadTimeDays: number | null
  previousLeadTimeDays: number | null
  addOns: { name: string; count: number; previousCount: number | null }[]
  peak: { weekday: number; hour: number; count: number }[]
  previousPeak: { weekday: number; hour: number; count: number }[]
}

export type ReportNoShows = {
  compare: boolean
  lines: { line: ServiceLine; label: string }[]
  series: Record<string, string | number | null>[]
  byLine: {
    line: ServiceLine
    label: string
    rate: number
    previousRate: number | null
    cancellationRate: number
    previousCancellationRate: number | null
  }[]
}

export function getReportOverview(input: ReportQueryInput) {
  return postReport<ReportOverview>("/api/v1/reports/overview", input)
}

export function getReportNoShows(input: ReportQueryInput) {
  return postReport<ReportNoShows>("/api/v1/reports/no-shows", input)
}
