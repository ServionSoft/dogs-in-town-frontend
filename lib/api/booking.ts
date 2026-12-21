import { notFound, request } from "@/lib/api/client"
import { effectiveClientId, requireSession } from "@/lib/api/guards"
import { isBoarding, type BookingDraft } from "@/lib/booking/draft"
import { memberDiscountPercent } from "@/lib/booking/price-adjustments"
import { quoteBooking } from "@/lib/booking/quote"
import { BOOKING_HORIZON_DAYS, closedReason, slotTimesFor } from "@/lib/booking/schedule"
import { todaySydney } from "@/lib/format"
import { getDb, type MockDb } from "@/lib/mock/db"
import { readSession } from "@/lib/session"
import { addDays, sydneyDateTime, weekday } from "@/lib/dates"
import type { Client, Id, IsoDate, IsoDateTime, ServiceCategory, ServiceLine, ServiceVariant, Site } from "@/lib/types"

export type SlotAvailability = { time: string; startAt: IsoDateTime; remaining: number; available: boolean }

export type DayAvailability = {
  date: IsoDate
  closedReason: string | null
  slots: SlotAvailability[]
}

const CAPACITY: Record<ServiceLine, number> = {
  intro: 2,
  playcare: 6,
  adventures: 4,
  grooming: 2,
  boarding: 4,
  pawties: 1,
  puppy_yoga: 8,
}

/** Deterministic pseudo-load so the same slot is always busy or free across reloads. */
function seededLoad(key: string, capacity: number) {
  let hash = 2166136261
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return Math.min(capacity, (hash >>> 0) % (capacity + 3))
}

function bookedCount(db: MockDb, siteId: Id, categoryId: Id, startAt: IsoDateTime, ignoreBookingIds: Id[] = []) {
  return db.bookings
    .filter(
      (booking) =>
        booking.siteId === siteId &&
        booking.categoryId === categoryId &&
        booking.startAt === startAt &&
        booking.status !== "cancelled" &&
        !ignoreBookingIds.includes(booking.id)
    )
    .reduce((total, booking) => total + booking.attendees, 0)
}

export type AvailabilityQuery = {
  categoryId: Id
  variantId: Id | null
  siteId: Id
  dogCount: number
  dates: IsoDate[]
  /** The caller's own bookings, so a reschedule doesn't count against itself. */
  ignoreBookingIds?: Id[]
}

/** The Doggy Bus run from this site that reaches the client's suburb, if any. */
export function transportZoneFor(db: MockDb, siteId: Id, client: Client) {
  return db.transportZones.find(
    (zone) => zone.hubSiteId === siteId && zone.suburbs.includes(client.address.suburb)
  )
}

/** Transport runs from hub sites only; with a client, only runs that reach their suburb. */
export function bookingSitesFor(
  db: MockDb,
  category: ServiceCategory,
  variant: ServiceVariant | null,
  client?: Client
) {
  return db.sites.filter((site) => {
    if (!site.categoryIds.includes(category.id)) return false
    if (!variant?.includesTransport) return true
    return site.isTransportHub && (!client || !!transportZoneFor(db, site.id, client))
  })
}

export function findService(db: MockDb, categoryId: Id | null, variantId: Id | null) {
  const category = db.categories.find((candidate) => candidate.id === categoryId)
  if (!category) notFound("Service")
  const variant = category.variants.find((candidate) => candidate.id === variantId) ?? null
  return { category, variant }
}

export type BookingSites = {
  sites: Site[]
  homeSiteId: Id | null
  /** Set when a transport option has no Doggy Bus run reaching the client. */
  transportUnavailableFor: string | null
}

export function currentClient(db: MockDb) {
  const clientId = effectiveClientId(requireSession())
  const client = db.clients.find((candidate) => candidate.id === clientId)
  if (!client) notFound("Client")
  return client
}

export function getBookingSites(query: { categoryId: Id; variantId: Id | null }) {
  return request<BookingSites>(() => {
    const db = getDb()
    const client = currentClient(db)
    const { category, variant } = findService(db, query.categoryId, query.variantId)
    const sites = bookingSitesFor(db, category, variant, client)
    return {
      sites,
      homeSiteId: client.homeSiteId,
      transportUnavailableFor: variant?.includesTransport && sites.length === 0 ? client.address.suburb : null,
    }
  })
}

export function computeAvailability(db: MockDb, query: AvailabilityQuery): DayAvailability[] {
  const { category, variant: chosen } = findService(db, query.categoryId, query.variantId)
  const site = bookingSitesFor(db, category, chosen).find((candidate) => candidate.id === query.siteId)
  if (!site) notFound("Location")

  const variant = chosen ?? category.variants[0]
  const today = todaySydney()
  const earliest = addDays(today, category.minNoticeDays)
  const latest = addDays(today, BOOKING_HORIZON_DAYS)
  const now = Date.now()
  const capacity = CAPACITY[category.serviceLine]

  return query.dates.map((date) => {
    const closed = closedReason(category, weekday(date))
    if (closed) return { date, closedReason: closed, slots: [] }
    if (date < earliest) {
      const reason = category.minNoticeDays > 0 ? `Book at least ${category.minNoticeDays} day(s) ahead` : "In the past"
      return { date, closedReason: reason, slots: [] }
    }
    if (date > latest) return { date, closedReason: "Not open for booking yet", slots: [] }

    const slots = slotTimesFor(category, variant.durationMinutes).map((time) => {
      const [hour, minute] = time.split(":").map(Number)
      const startAt = sydneyDateTime(date, hour, minute)
      const taken =
        seededLoad(`${site.id}|${category.id}|${startAt}`, capacity) +
        bookedCount(db, site.id, category.id, startAt, query.ignoreBookingIds)
      const remaining = Math.max(0, capacity - taken)
      const inFuture = new Date(startAt).getTime() > now
      return { time, startAt, remaining, available: inFuture && remaining >= query.dogCount }
    })
    return { date, closedReason: null, slots }
  })
}

export function getAvailability(query: AvailabilityQuery) {
  return request(() => {
    const db = getDb()
    const session = readSession()
    const clientId = session?.role === "client" ? session.userId : session?.impersonatingClientId
    const ignoreBookingIds = (query.ignoreBookingIds ?? []).filter((id) => {
      const booking = db.bookings.find((candidate) => candidate.id === id)
      return !!booking && !!clientId && booking.clientId === clientId
    })
    return computeAvailability(db, { ...query, ignoreBookingIds })
  })
}

/** Prices the draft the same way checkout will; null until an option is chosen. */
export function quoteDraft(draft: BookingDraft) {
  return request(() => {
    const db = getDb()
    const { category, variant } = findService(db, draft.categoryId, draft.variantId)
    if (!variant) return null
    const session = readSession()
    const clientId = session?.role === "client" ? session.userId : (session?.impersonatingClientId ?? null)
    let dogs: MockDb["dogs"] = []
    if (draft.dogIds.length > 0 && clientId) {
      dogs = db.dogs.filter((dog) => draft.dogIds.includes(dog.id) && dog.clientId === clientId)
    }
    const addOns = db.addOns.filter(
      (addOn) => draft.addOnIds.includes(addOn.id) && category.addOnIds.includes(addOn.id)
    )
    const nights = isBoarding(category) ? draft.nights : 0
    return quoteBooking({
      category,
      variant,
      dogs,
      attendees: draft.attendees,
      dateCount: draft.slots.length,
      nights,
      addOns,
      memberDiscountPercent: memberDiscountPercent(db, clientId, category),
      stays: draft.slots.map((slot) => ({ date: slot.date, nights })),
      longWeekendDates: db.rules.longWeekendDates,
      longWeekendSurchargePercent: db.rules.longWeekendSurchargePercent,
    })
  })
}
