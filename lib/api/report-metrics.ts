import { request } from "@/lib/api/client"
import {
  bookingsIn,
  bucketLabels,
  daysBetween,
  lineSelected,
  median,
  openReport,
  presentMetric,
  shortLabel,
  sydneyHour,
  weekdayIndex,
  weekStart,
  type ReportQueryInput,
  type ReportWindow,
} from "@/lib/api/report-query"
import { SERVICE_LINE_LABELS } from "@/lib/catalogue-display"
import { toSydneyDate } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import type { DailyMetric, IsoDate, ServiceLine } from "@/lib/types"

function metricsIn(window: ReportWindow, from: IsoDate, to: IsoDate) {
  return getDb()
    .dailyMetrics.filter(
      (metric) =>
        window.siteIds.includes(metric.siteId) &&
        metric.date >= from &&
        metric.date <= to &&
        lineSelected(window, metric.serviceLine)
    )
    .map(presentMetric)
}

function fold(rows: DailyMetric[]) {
  const totals = rows.reduce(
    (sum, row) => ({
      bookings: sum.bookings + row.bookings,
      dogs: sum.dogs + row.dogs,
      newDogs: sum.newDogs + row.newDogs,
      revenueCents: sum.revenueCents + row.revenueCents,
      noShows: sum.noShows + row.noShows,
      cancellations: sum.cancellations + row.cancellations,
    }),
    { bookings: 0, dogs: 0, newDogs: 0, revenueCents: 0, noShows: 0, cancellations: 0 }
  )
  return {
    ...totals,
    averageCents: totals.bookings === 0 ? 0 : Math.round(totals.revenueCents / totals.bookings),
    noShowRate: totals.bookings === 0 ? 0 : totals.noShows / totals.bookings,
    returningDogs: Math.max(0, totals.dogs - totals.newDogs),
  }
}

function seriesValues(window: ReportWindow, from: IsoDate, to: IsoDate, pick: (row: DailyMetric) => number) {
  const { daily, keys } = bucketLabels(from, to)
  const totals = new Map(keys.map((key) => [key, 0]))
  for (const row of metricsIn(window, from, to)) {
    const key = daily ? row.date : weekStart(row.date)
    totals.set(key, (totals.get(key) ?? 0) + pick(row))
  }
  return { keys, values: keys.map((key) => totals.get(key) ?? 0) }
}

function leadDays(window: ReportWindow, from: IsoDate, to: IsoDate) {
  const samples = bookingsIn(window, from, to, false).map((booking) =>
    daysBetween(toSydneyDate(booking.createdAt), toSydneyDate(booking.startAt))
  )
  return median(samples)
}

function addOnCounts(window: ReportWindow, from: IsoDate, to: IsoDate) {
  const counts = new Map<string, { name: string; count: number }>()
  for (const booking of bookingsIn(window, from, to, false)) {
    for (const addOn of booking.addOns) {
      const row = counts.get(addOn.addOnId) ?? { name: addOn.name, count: 0 }
      row.count += 1
      counts.set(addOn.addOnId, row)
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 8)
}

function peakCells(window: ReportWindow, from: IsoDate, to: IsoDate) {
  const cells = new Map<string, number>()
  for (const booking of bookingsIn(window, from, to, false)) {
    const key = `${weekdayIndex(toSydneyDate(booking.startAt))}-${sydneyHour(booking.startAt)}`
    cells.set(key, (cells.get(key) ?? 0) + 1)
  }
  return [...cells.entries()].map(([key, count]) => {
    const [weekday, hour] = key.split("-").map(Number)
    return { weekday, hour, count }
  })
}

export function getReportOverview(input: ReportQueryInput) {
  return request(() => {
    const window = openReport(input)
    const current = fold(metricsIn(window, window.from, window.to))
    const previous = window.compare ? fold(metricsIn(window, window.previousFrom, window.previousTo)) : null
    const bookings = seriesValues(window, window.from, window.to, (row) => row.bookings)
    const previousBookings = window.compare
      ? seriesValues(window, window.previousFrom, window.previousTo, (row) => row.bookings).values
      : null
    const currentAddOns = addOnCounts(window, window.from, window.to)
    const previousAddOns = window.compare ? addOnCounts(window, window.previousFrom, window.previousTo) : []
    const previousByName = new Map(previousAddOns.map((row) => [row.name, row.count]))
    return {
      compare: window.compare,
      bucket: bucketLabels(window.from, window.to).daily ? "day" : "week",
      current,
      previous,
      series: bookings.keys.map((key, index) => ({
        label: shortLabel(key),
        bookings: bookings.values[index],
        previousBookings: previousBookings?.[index] ?? null,
      })),
      mix: [
        { label: "New", current: current.newDogs, previous: previous?.newDogs ?? null },
        { label: "Returning", current: current.returningDogs, previous: previous?.returningDogs ?? null },
      ],
      leadTimeDays: leadDays(window, window.from, window.to),
      previousLeadTimeDays: window.compare ? leadDays(window, window.previousFrom, window.previousTo) : null,
      addOns: currentAddOns.map((row) => ({
        name: row.name,
        count: row.count,
        previousCount: window.compare ? (previousByName.get(row.name) ?? 0) : null,
      })),
      peak: peakCells(window, window.from, window.to),
      previousPeak: window.compare ? peakCells(window, window.previousFrom, window.previousTo) : [],
    }
  })
}

export function getReportNoShows(input: ReportQueryInput) {
  return request(() => {
    const window = openReport(input)
    const rateOf = (rows: DailyMetric[], pick: (totals: ReturnType<typeof fold>) => number) => {
      const totals = fold(rows)
      return totals.bookings === 0 ? 0 : Math.round((pick(totals) / totals.bookings) * 1000) / 10
    }
    const selected = (window.serviceLines ?? (Object.keys(SERVICE_LINE_LABELS) as ServiceLine[])).filter((line) =>
      lineSelected(window, line)
    )
    const currentPairs = new Map(selected.map((line) => [line, seriesPair({ ...window, serviceLines: [line] }, window.from, window.to)]))
    const previousPairs = window.compare
      ? new Map(selected.map((line) => [line, seriesPair({ ...window, serviceLines: [line] }, window.previousFrom, window.previousTo)]))
      : null
    const keys = seriesPair({ ...window, serviceLines: [] }, window.from, window.to).keys
    const lineRows = (line: ServiceLine, from: typeof window.from, to: typeof window.to) =>
      metricsIn({ ...window, serviceLines: [line] }, from, to)
    return {
      compare: window.compare,
      lines: selected.map((line) => ({ line, label: SERVICE_LINE_LABELS[line] })),
      series: keys.map((key, index) => {
        const point: Record<string, string | number | null> = { label: shortLabel(key) }
        for (const line of selected) {
          point[`noShow_${line}`] = currentPairs.get(line)?.rates[index] ?? 0
          point[`cancel_${line}`] = currentPairs.get(line)?.cancellations[index] ?? 0
          point[`previousNoShow_${line}`] = previousPairs ? (previousPairs.get(line)?.rates[index] ?? 0) : null
          point[`previousCancel_${line}`] = previousPairs ? (previousPairs.get(line)?.cancellations[index] ?? 0) : null
        }
        return point
      }),
      byLine: selected.map((line) => ({
        line,
        label: SERVICE_LINE_LABELS[line],
        rate: rateOf(lineRows(line, window.from, window.to), (totals) => totals.noShows),
        previousRate: window.compare
          ? rateOf(lineRows(line, window.previousFrom, window.previousTo), (totals) => totals.noShows)
          : null,
        cancellationRate: rateOf(lineRows(line, window.from, window.to), (totals) => totals.cancellations),
        previousCancellationRate: window.compare
          ? rateOf(lineRows(line, window.previousFrom, window.previousTo), (totals) => totals.cancellations)
          : null,
      })),
    }
  })
}

function seriesPair(window: ReportWindow, from: IsoDate, to: IsoDate) {
  const bookings = seriesValues(window, from, to, (row) => row.bookings)
  const noShows = seriesValues(window, from, to, (row) => row.noShows)
  const cancellations = seriesValues(window, from, to, (row) => row.cancellations)
  const percent = (part: number, count: number) => (count === 0 ? 0 : Math.round((part / count) * 1000) / 10)
  return {
    keys: bookings.keys,
    rates: bookings.values.map((count, index) => percent(noShows.values[index], count)),
    cancellations: bookings.values.map((count, index) => percent(cancellations.values[index], count)),
  }
}
