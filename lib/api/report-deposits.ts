import { bookingOutstandingCents } from "@/lib/booking-math"
import { request } from "@/lib/api/client"
import { bookingsIn, bucketLabels, lineSelected, openReport, presentMetric, shortLabel, weekStart, type ReportQueryInput, type ReportWindow } from "@/lib/api/report-query"
import { getDb } from "@/lib/mock/db"
import type { IsoDate } from "@/lib/types"

function moneySeries(window: ReportWindow, from: IsoDate, to: IsoDate) {
  const { daily, keys } = bucketLabels(from, to)
  const deposits = new Map(keys.map((key) => [key, 0]))
  const balances = new Map(keys.map((key) => [key, 0]))
  for (const row of getDb().dailyMetrics.map(presentMetric)) {
    if (!window.siteIds.includes(row.siteId) || row.date < from || row.date > to) continue
    if (!lineSelected(window, row.serviceLine)) continue
    const key = daily ? row.date : weekStart(row.date)
    deposits.set(key, (deposits.get(key) ?? 0) + row.depositsCents)
    balances.set(key, (balances.get(key) ?? 0) + row.balancesCollectedCents)
  }
  return {
    keys,
    deposits: keys.map((key) => deposits.get(key) ?? 0),
    balances: keys.map((key) => balances.get(key) ?? 0),
  }
}

function outstandingBySite(window: ReportWindow, from: IsoDate, to: IsoDate) {
  const payments = getDb().payments
  const totals = new Map<string, number>()
  for (const booking of bookingsIn(window, from, to, false)) {
    const due = bookingOutstandingCents(booking, payments)
    totals.set(booking.siteId, (totals.get(booking.siteId) ?? 0) + due)
  }
  return totals
}

export function getReportDeposits(input: ReportQueryInput) {
  return request(() => {
    const window = openReport(input)
    const current = moneySeries(window, window.from, window.to)
    const previous = window.compare ? moneySeries(window, window.previousFrom, window.previousTo) : null
    const due = outstandingBySite(window, window.from, window.to)
    const previousDue = window.compare ? outstandingBySite(window, window.previousFrom, window.previousTo) : new Map()
    const sites = getDb().sites.filter((site) => window.siteIds.includes(site.id))
    const bySite = sites.map((site) => {
      const rows = getDb()
        .dailyMetrics.map(presentMetric)
        .filter((row) => row.siteId === site.id && lineSelected(window, row.serviceLine))
      const inRange = (from: IsoDate, to: IsoDate) =>
        rows.filter((row) => row.date >= from && row.date <= to).reduce(
          (sum, row) => ({
            depositsCents: sum.depositsCents + row.depositsCents,
            balancesCents: sum.balancesCents + row.balancesCollectedCents,
          }),
          { depositsCents: 0, balancesCents: 0 }
        )
      const now = inRange(window.from, window.to)
      const before = window.compare ? inRange(window.previousFrom, window.previousTo) : null
      return {
        siteId: site.id,
        name: site.name,
        ...now,
        outstandingCents: due.get(site.id) ?? 0,
        previousDepositsCents: before?.depositsCents ?? null,
        previousBalancesCents: before?.balancesCents ?? null,
        previousOutstandingCents: window.compare ? (previousDue.get(site.id) ?? 0) : null,
      }
    })
    const total = (pick: (row: (typeof bySite)[number]) => number | null) =>
      bySite.reduce((sum, row) => sum + (pick(row) ?? 0), 0)
    return {
      compare: window.compare,
      series: current.keys.map((key, index) => ({
        label: shortLabel(key),
        depositsCents: current.deposits[index],
        balancesCents: current.balances[index],
        previousDepositsCents: previous?.deposits[index] ?? null,
        previousBalancesCents: previous?.balances[index] ?? null,
      })),
      bySite,
      totals: {
        depositsCents: total((row) => row.depositsCents),
        balancesCents: total((row) => row.balancesCents),
        outstandingCents: total((row) => row.outstandingCents),
        previousDepositsCents: window.compare ? total((row) => row.previousDepositsCents) : null,
        previousBalancesCents: window.compare ? total((row) => row.previousBalancesCents) : null,
        previousOutstandingCents: window.compare ? total((row) => row.previousOutstandingCents) : null,
      },
    }
  })
}
