import { z } from "zod"

import { forbidden, getMockSettings, parseInput, request, setMockSettings } from "@/lib/api/client"
import { accessibleSiteIds, requireCapability } from "@/lib/api/guards"
import { addDays } from "@/lib/dates"
import { BUSINESS_TIME_ZONE, toSydneyDate } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import { SERVICE_LINE_LABELS } from "@/lib/catalogue-display"
import type { Booking, DailyMetric, Id, IsoDate, IsoDateTime, ServiceLine } from "@/lib/types"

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
  /** Omitted means every service line. An empty list matches nothing. */
  serviceLines: ServiceLine[] | undefined
  from: IsoDate
  to: IsoDate
  compare: boolean
  previousFrom: IsoDate
  previousTo: IsoDate
}

export function allowedReportSites() {
  const session = requireCapability("reports.view")
  const db = getDb()
  const everySite = session.role === "admin" || (session.role === "manager" && getMockSettings().managerReportsAllSites)
  const ids = everySite ? db.sites.map((site) => site.id) : accessibleSiteIds(session)
  return db.sites.filter((site) => ids.includes(site.id))
}

/** Long-weekend dates raise that day's volume by the surcharge percent. */
export function presentMetric(row: DailyMetric): DailyMetric {
  const rules = getDb().rules
  if (!rules.longWeekendDates.includes(row.date) || rules.longWeekendSurchargePercent <= 0) return row
  const factor = 1 + rules.longWeekendSurchargePercent / 100
  const scale = (value: number) => Math.round(value * factor)
  return {
    ...row,
    bookings: scale(row.bookings),
    dogs: scale(row.dogs),
    newDogs: scale(row.newDogs),
    revenueCents: scale(row.revenueCents),
    depositsCents: scale(row.depositsCents),
    balancesCollectedCents: scale(row.balancesCollectedCents),
  }
}

export function setManagerReportScope(allSites: boolean) {
  return request(() => {
    const session = requireCapability("reports.view")
    if (session.role !== "manager") forbidden()
    setMockSettings({ ...getMockSettings(), managerReportsAllSites: allSites })
    return { allSites }
  })
}

export function getReportFilters() {
  return request(() => {
    const session = requireCapability("reports.view")
    const sites = allowedReportSites()
    return {
      sites: sites.map((site) => ({ id: site.id, name: site.name })),
      serviceLines: (Object.keys(SERVICE_LINE_LABELS) as ServiceLine[]).map((id) => ({
        id,
        label: SERVICE_LINE_LABELS[id],
      })),
      managerScope: session.role === "manager" ? (getMockSettings().managerReportsAllSites ? "all" : "assigned") : null,
      refreshedAt: getDb().metricsGeneratedAt,
    }
  })
}

export function openReport(input: ReportQueryInput): ReportWindow {
  const data = parseInput(reportQuerySchema, input)
  const allowed = allowedReportSites().map((site) => site.id)
  const span = daysBetween(data.from, data.to)
  const previousTo = addDays(data.from, -1)
  return {
    siteIds: data.siteIds === undefined ? allowed : data.siteIds.filter((id) => allowed.includes(id)),
    serviceLines: data.serviceLines,
    from: data.from,
    to: data.to,
    compare: data.compare !== false,
    previousFrom: addDays(previousTo, -span),
    previousTo,
  }
}

export function daysBetween(from: IsoDate, to: IsoDate) {
  const start = Date.parse(`${from}T00:00:00Z`)
  const end = Date.parse(`${to}T00:00:00Z`)
  return Math.round((end - start) / 86_400_000)
}

export function eachDate(from: IsoDate, to: IsoDate) {
  const dates: IsoDate[] = []
  for (let date = from; date <= to; date = addDays(date, 1)) dates.push(date)
  return dates
}

/** Monday of the week containing this Sydney date. */
export function weekStart(date: IsoDate): IsoDate {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay()
  return addDays(date, day === 0 ? -6 : 1 - day)
}

export function shortLabel(date: IsoDate) {
  const [year, month, day] = date.split("-").map(Number)
  return new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, day))
  )
}

export function weekdayIndex(date: IsoDate) {
  return new Date(`${date}T12:00:00Z`).getUTCDay()
}

export function sydneyHour(value: IsoDateTime) {
  const hour = new Intl.DateTimeFormat("en-AU", {
    timeZone: BUSINESS_TIME_ZONE,
    hour: "2-digit",
    hourCycle: "h23",
  })
    .formatToParts(new Date(value))
    .find((part) => part.type === "hour")?.value
  return Number(hour ?? "0") % 24
}

export function lineSelected(window: ReportWindow, line: ServiceLine | undefined) {
  if (!line) return false
  if (window.serviceLines === undefined) return true
  return window.serviceLines.includes(line)
}

const ATTENDED = new Set<Booking["status"]>(["confirmed", "checked_in", "ready_for_pickup", "completed"])

export function isAttended(status: Booking["status"]) {
  return ATTENDED.has(status)
}

export function bookingsIn(window: ReportWindow, from: IsoDate, to: IsoDate, attendedOnly: boolean) {
  const lines = new Map(getDb().categories.map((category) => [category.id, category.serviceLine]))
  return getDb().bookings.filter((booking) => {
    if (attendedOnly ? !ATTENDED.has(booking.status) : booking.status === "cancelled") return false
    const date = toSydneyDate(booking.startAt)
    if (date < from || date > to) return false
    if (!window.siteIds.includes(booking.siteId)) return false
    return lineSelected(window, lines.get(booking.categoryId))
  })
}

export function median(values: number[]) {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
}

/** Daily points for a short range, otherwise one point per week. */
export function bucketLabels(from: IsoDate, to: IsoDate) {
  const daily = daysBetween(from, to) <= 21
  const keys: IsoDate[] = []
  for (const date of eachDate(from, to)) {
    const key = daily ? date : weekStart(date)
    if (keys[keys.length - 1] !== key) keys.push(key)
  }
  return { daily, keys }
}
