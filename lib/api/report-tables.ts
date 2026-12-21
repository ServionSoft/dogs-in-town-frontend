import { request } from "@/lib/api/client"
import { daysBetween, isAttended, lineSelected, openReport, type ReportQueryInput } from "@/lib/api/report-query"
import { toSydneyDate } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import type { IsoDate, PackageProduct, ServiceLine } from "@/lib/types"

function names() {
  const db = getDb()
  return {
    db,
    clients: new Map(db.clients.map((client) => [client.id, client])),
    dogs: new Map(db.dogs.map((dog) => [dog.id, dog])),
    categories: new Map(db.categories.map((category) => [category.id, category])),
  }
}

function owner(client: { firstName: string; lastName: string }) {
  return `${client.firstName} ${client.lastName}`
}

function dogLabel(dogIds: string[], dogs: ReturnType<typeof names>["dogs"]) {
  return dogIds.map((id) => dogs.get(id)?.name).filter(Boolean).join(", ")
}

export function getReportLapsed(input: ReportQueryInput) {
  return request(() => {
    const window = openReport(input)
    const { db, clients, dogs, categories } = names()
    const last = new Map<string, { dogId: string; categoryId: string; date: IsoDate }>()
    for (const booking of db.bookings) {
      if (!booking.dogId || !isAttended(booking.status)) continue
      if (!window.siteIds.includes(booking.siteId)) continue
      const category = categories.get(booking.categoryId)
      if (!category || !lineSelected(window, category.serviceLine)) continue
      const date = toSydneyDate(booking.startAt)
      if (date > window.to) continue
      const key = `${booking.dogId}:${booking.categoryId}`
      const existing = last.get(key)
      if (!existing || date > existing.date) last.set(key, { dogId: booking.dogId, categoryId: booking.categoryId, date })
    }
    const rows = [...last.values()].flatMap((visit) => {
      const weeksLimit = db.rules.lapsedWeeksByCategoryId[visit.categoryId]
      const since = Math.floor(daysBetween(visit.date, window.to) / 7)
      if (!weeksLimit || since < weeksLimit) return []
      const dog = dogs.get(visit.dogId)
      const client = dog ? clients.get(dog.clientId) : undefined
      const category = categories.get(visit.categoryId)
      if (!dog || !client || !category) return []
      return [
        {
          id: `${visit.dogId}:${visit.categoryId}`,
          dogName: dog.name,
          ownerName: owner(client),
          email: client.email,
          phone: client.phone,
          serviceName: category.name,
          lastVisit: visit.date,
          weeksSince: since,
        },
      ]
    })
    rows.sort((a, b) => b.weeksSince - a.weeksSince)
    return { rows }
  })
}

function coveredLines(product: PackageProduct): ServiceLine[] {
  if (product.dayType === "adventure_only") return ["adventures"]
  return product.includesAdventure ? ["playcare", "adventures"] : ["playcare"]
}

export function getReportInactivePackages(input: ReportQueryInput) {
  return request(() => {
    const window = openReport(input)
    const { db, clients, dogs, categories } = names()
    const rows = db.packagePasses.flatMap((pass) => {
      const remaining = pass.visitsTotal - pass.visitsUsed
      if (pass.status !== "active" || remaining <= 0) return []
      const client = clients.get(pass.clientId)
      const product = db.packageProducts.find((item) => item.id === pass.productId)
      if (!client || !product || !window.siteIds.includes(client.homeSiteId)) return []
      const lines = coveredLines(product)
      if (window.serviceLines && !lines.some((line) => window.serviceLines?.includes(line))) return []
      const visits = db.bookings.filter((booking) => {
        if (!booking.dogId || !pass.dogIds.includes(booking.dogId) || !isAttended(booking.status)) return false
        const category = categories.get(booking.categoryId)
        return category ? lines.includes(category.serviceLine) : false
      })
      const dates = visits.map((booking) => toSydneyDate(booking.startAt)).sort()
      const lastVisit = dates.filter((date) => date <= window.to).at(-1) ?? null
      const usedInRange = dates.some((date) => date >= window.from && date <= window.to)
      if (usedInRange) return []
      const sinceDate = lastVisit ?? toSydneyDate(pass.purchasedAt)
      return [
        {
          id: pass.id,
          packageName: product.name,
          dogNames: dogLabel(pass.dogIds, dogs),
          ownerName: owner(client),
          lastVisit,
          weeksSince: Math.floor(daysBetween(sinceDate, window.to) / 7),
          sessionsRemaining: remaining,
          expiresAt: toSydneyDate(pass.expiresAt),
        },
      ]
    })
    rows.sort((a, b) => b.weeksSince - a.weeksSince)
    return { rows }
  })
}

const MEMBERSHIP_STATUS = {
  active: "Active",
  paused: "Paused",
  pause_requested: "Pause requested",
  payment_failed: "Failed payment",
  cancelled: "Cancelled",
} as const

export function getReportMemberships(input: ReportQueryInput) {
  return request(() => {
    const window = openReport(input)
    const playcare = lineSelected(window, "playcare")
    const { db, clients, dogs } = names()
    const empty = Object.keys(MEMBERSHIP_STATUS).map((status) => ({
      status,
      label: MEMBERSHIP_STATUS[status as keyof typeof MEMBERSHIP_STATUS],
      joined: 0,
      previousJoined: window.compare ? 0 : null,
    }))
    if (!playcare) return { compare: window.compare, byStatus: empty, rows: [] }
    const visible = db.memberships.filter((membership) => {
      const client = clients.get(membership.clientId)
      return client ? window.siteIds.includes(client.homeSiteId) : false
    })
    const countJoined = (from: IsoDate, to: IsoDate, status: string) =>
      visible.filter((membership) => {
        const joined = toSydneyDate(membership.joinedAt)
        return membership.status === status && joined >= from && joined <= to
      }).length
    const byStatus = empty.map((row) => ({
      ...row,
      joined: countJoined(window.from, window.to, row.status),
      previousJoined: window.compare ? countJoined(window.previousFrom, window.previousTo, row.status) : null,
    }))
    const rows = visible.flatMap((membership) => {
      if (toSydneyDate(membership.joinedAt) > window.to) return []
      const client = clients.get(membership.clientId)
      const plan = db.membershipPlans.find((item) => item.id === membership.planId)
      if (!client || !plan) return []
      return [
        {
          id: membership.id,
          clientName: owner(client),
          dogNames: dogLabel(membership.dogIds, dogs),
          planName: plan.name,
          status: MEMBERSHIP_STATUS[membership.status],
          nextChargeAt: membership.nextChargeAt ? toSydneyDate(membership.nextChargeAt) : null,
          joinedAt: toSydneyDate(membership.joinedAt),
        },
      ]
    })
    return { compare: window.compare, byStatus, rows }
  })
}
