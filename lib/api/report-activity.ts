import { postReport, type ReportQueryInput } from "@/lib/api/report-query"
import type { ServiceLine } from "@/lib/types"

export type RetentionReport = {
  compare: boolean
  frequency: number
  previousFrequency: number | null
  series: Record<string, string | number | null>[]
  byLine: { line: ServiceLine; label: string; rate: number; previousRate: number | null }[]
  dogs: { id: string; dogName: string; ownerName: string; bookings: number; service: string }[]
}

export type IntroReport = {
  compare: boolean
  steps: { label: string; count: number; previousCount: number | null }[]
}

export function getReportRetention(input: ReportQueryInput) {
  return postReport<RetentionReport>("/api/v1/reports/retention", input)
}

export function getReportIntro(input: ReportQueryInput) {
  return postReport<IntroReport>("/api/v1/reports/intro", input)
}
