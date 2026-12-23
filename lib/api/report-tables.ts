import { apiSend } from "@/lib/api/http"
import { postReport, type ReportQueryInput } from "@/lib/api/report-query"

export type LapsedRow = {
  id: string
  dogName: string
  ownerName: string
  email: string
  phone: string
  serviceName: string
  lastVisit: string
  weeksSince: number
}

export type InactivePackageRow = {
  id: string
  packageName: string
  dogNames: string
  ownerName: string
  lastVisit: string | null
  weeksSince: number
  sessionsRemaining: number
  expiresAt: string
}

export type MembershipReport = {
  compare: boolean
  byStatus: { status: string; label: string; joined: number; previousJoined: number | null }[]
  rows: {
    id: string
    clientName: string
    dogNames: string
    planName: string
    status: string
    nextChargeAt: string | null
    joinedAt: string
  }[]
}

export function getReportLapsed(input: ReportQueryInput) {
  return postReport<{ rows: LapsedRow[] }>("/api/v1/reports/lapsed", input)
}

export function notifyLapsedClient(input: { email: string; name?: string; service?: string }) {
  return apiSend<{ queued: true; emailStatus?: string }>("/api/v1/reports/lapsed/notify", "POST", input)
}

export function getReportInactivePackages(input: ReportQueryInput) {
  return postReport<{ rows: InactivePackageRow[] }>("/api/v1/reports/inactive-packages", input)
}

export function getReportMemberships(input: ReportQueryInput) {
  return postReport<MembershipReport>("/api/v1/reports/memberships", input)
}
