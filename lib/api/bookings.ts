import { notFound, paginate, request } from "@/lib/api/client"
import {
  accessibleSiteIds,
  assertClientAccess,
  assertSiteAccess,
  effectiveClientId,
  requireCapability,
  requireSession,
} from "@/lib/api/guards"
import {
  bookingOutstandingCents,
  bookingPaidCents,
  bookingTotalCents,
} from "@/lib/booking-math"
import { formatAttendees, toSydneyDate } from "@/lib/format"
import { getDb, type MockDb } from "@/lib/mock/db"
import type {
  Booking,
  BookingSource,
  BookingStatus,
  Client,
  Dog,
  Id,
  IsoDate,
  Payment,
  PaymentMethod,
  PurchaseFlow,
  ServiceCategory,
  ServiceLine,
  ServiceVariant,
} from "@/lib/types"

export type BookingSummary = {
  id: Id
  reference: string
  groupId: Id
  status: BookingStatus
  source: BookingSource
  startAt: string
  endAt: string
  nights: number
  siteId: Id
  siteName: string
  categoryId: Id
  categoryName: string
  serviceLine: ServiceLine
  flow: PurchaseFlow
  variantName: string
  clientId: Id
  clientName: string
  dogId: Id | null
  /** The dog's name, or the attendee count for classes booked for people. */
  dogName: string
  attendees: number
  totalCents: number
  depositCents: number
  paidCents: number
  outstandingCents: number
  hasTransport: boolean
  isPassRedemption: boolean
  hasCardOnFile: boolean
  dogFlagCount: number
}

export type BookingDetail = {
  summary: BookingSummary
  booking: Booking
  client: Client
  /** Null for classes booked for people. */
  dog: Dog | null
  category: ServiceCategory
  variant: ServiceVariant
  payments: Payment[]
  paymentMethod: PaymentMethod | null
  groupBookings: BookingSummary[]
}

const ACTIVE_STATUSES = new Set<BookingStatus>(["confirmed", "checked_in", "ready_for_pickup"])

export type BookingListView = "upcoming" | "past" | "requests"

/** Requests stay in their own list, even after the requested time has passed. */
export function bookingListView(booking: Pick<Booking, "status" | "endAt">, now = new Date().toISOString()): BookingListView {
  if (booking.status === "requested") return "requests"
  if (ACTIVE_STATUSES.has(booking.status) && booking.endAt >= now) return "upcoming"
  return "past"
}

export type BookingFilters = {
  clientId?: Id
  siteId?: Id
  from?: IsoDate
  to?: IsoDate
  statuses?: BookingStatus[]
  serviceLines?: ServiceLine[]
  categoryIds?: Id[]
  withTransport?: boolean
  search?: string
  sort?: "asc" | "desc"
  page?: number
  pageSize?: number
}

export function toBookingSummary(db: MockDb, booking: Booking): BookingSummary {
  const client = db.clients.find((candidate) => candidate.id === booking.clientId)
  const dog = db.dogs.find((candidate) => candidate.id === booking.dogId)
  const category = db.categories.find((candidate) => candidate.id === booking.categoryId)
  const variant = category?.variants.find((candidate) => candidate.id === booking.variantId)
  const site = db.sites.find((candidate) => candidate.id === booking.siteId)
  return {
    id: booking.id,
    reference: booking.reference,
    groupId: booking.groupId,
    status: booking.status,
    source: booking.source,
    startAt: booking.startAt,
    endAt: booking.endAt,
    nights: booking.nights,
    siteId: booking.siteId,
    siteName: site?.name ?? booking.siteId,
    categoryId: booking.categoryId,
    categoryName: category?.name ?? booking.categoryId,
    serviceLine: category?.serviceLine ?? "playcare",
    flow: category?.flow ?? "instant",
    variantName: variant?.name ?? "",
    clientId: booking.clientId,
    clientName: client ? `${client.firstName} ${client.lastName}` : "Unknown client",
    dogId: booking.dogId,
    dogName: booking.dogId === null ? formatAttendees(booking.attendees) : (dog?.name ?? "Unknown dog"),
    attendees: booking.attendees,
    totalCents: bookingTotalCents(booking),
    depositCents: booking.depositCents,
    paidCents: bookingPaidCents(booking, db.payments),
    outstandingCents: bookingOutstandingCents(booking, db.payments),
    hasTransport: booking.transportLegs.length > 0,
    isPassRedemption: booking.passRedemptionId !== null,
    hasCardOnFile: db.paymentMethods.some((method) => method.clientId === booking.clientId),
    dogFlagCount: dog?.flags.length ?? 0,
  }
}

function matchesFilters(db: MockDb, booking: Booking, filters: BookingFilters) {
  const date = toSydneyDate(booking.startAt)
  if (filters.clientId && booking.clientId !== filters.clientId) return false
  if (filters.siteId && booking.siteId !== filters.siteId) return false
  if (filters.from && date < filters.from) return false
  if (filters.to && date > filters.to) return false
  if (filters.statuses?.length && !filters.statuses.includes(booking.status)) return false
  if (filters.categoryIds?.length && !filters.categoryIds.includes(booking.categoryId)) return false
  if (filters.withTransport && booking.transportLegs.length === 0) return false
  if (filters.serviceLines?.length) {
    const category = db.categories.find((candidate) => candidate.id === booking.categoryId)
    if (!category || !filters.serviceLines.includes(category.serviceLine)) return false
  }
  if (filters.search) {
    const query = filters.search.toLowerCase()
    const client = db.clients.find((candidate) => candidate.id === booking.clientId)
    const dog = db.dogs.find((candidate) => candidate.id === booking.dogId)
    const haystack = [
      booking.reference,
      client?.firstName,
      client?.lastName,
      client?.email,
      dog?.name,
    ]
      .join(" ")
      .toLowerCase()
    if (!haystack.includes(query)) return false
  }
  return true
}

/** Staff list: scoped to the caller's sites. */
export function listBookings(filters: BookingFilters = {}) {
  return request(() => {
    const session = requireCapability("bookings.view")
    if (filters.siteId) assertSiteAccess(session, filters.siteId)
    const sites = accessibleSiteIds(session)
    const db = getDb()
    const direction = filters.sort === "desc" ? -1 : 1
    const items = db.bookings
      .filter((booking) => sites.includes(booking.siteId) && matchesFilters(db, booking, filters))
      .sort((a, b) => a.startAt.localeCompare(b.startAt) * direction)
      .map((booking) => toBookingSummary(db, booking))
    return paginate(items, filters.page, filters.pageSize ?? 25)
  })
}

/** The signed-in client's own bookings, split the way the account page shows them. */
export function listMyBookings(view: BookingListView, page = 1) {
  return request(() => {
    const clientId = effectiveClientId(requireSession())
    const db = getDb()
    const direction = view === "past" ? -1 : 1
    const items = db.bookings
      .filter((booking) => booking.clientId === clientId && bookingListView(booking) === view)
      .sort((a, b) => a.startAt.localeCompare(b.startAt) * direction)
      .map((booking) => toBookingSummary(db, booking))
    return paginate(items, page, 10)
  })
}

/** Client list: only the signed-in (or impersonated) client's bookings. */
export function listClientBookings(clientId: Id, filters: BookingFilters = {}) {
  return request(() => {
    const session = requireSession()
    assertClientAccess(session, clientId)
    const db = getDb()
    const direction = filters.sort === "desc" ? -1 : 1
    const items = db.bookings
      .filter((booking) => booking.clientId === clientId && matchesFilters(db, booking, filters))
      .sort((a, b) => a.startAt.localeCompare(b.startAt) * direction)
      .map((booking) => toBookingSummary(db, booking))
    return paginate(items, filters.page, filters.pageSize ?? 25)
  })
}

export type BookingResult = {
  groupId: Id
  status: BookingStatus
  flow: PurchaseFlow
  isRecurring: boolean
  categoryName: string
  siteName: string
  siteAddress: string
  bookings: BookingSummary[]
  paidNowCents: number
  dueInStoreCents: number
}

/** What the client sees right after checkout: every booking created in one go. */
export function getBookingResult(groupId: Id) {
  return request((): BookingResult => {
    const session = requireSession()
    const db = getDb()
    const group = db.bookingGroups.find((candidate) => candidate.id === groupId)
    if (!group) notFound("Booking")
    assertClientAccess(session, group.clientId)
    const bookings = db.bookings.filter((booking) => group.bookingIds.includes(booking.id))
    const first = bookings[0]
    if (!first) notFound("Booking")
    const category = db.categories.find((candidate) => candidate.id === first.categoryId)
    const site = db.sites.find((candidate) => candidate.id === first.siteId)
    const summaries = bookings.map((booking) => toBookingSummary(db, booking))
    return {
      groupId,
      status: first.status,
      flow: category?.flow ?? "instant",
      isRecurring: group.isRecurring,
      categoryName: category?.name ?? first.categoryId,
      siteName: site?.name ?? first.siteId,
      siteAddress: site ? `${site.address}, ${site.suburb} ${site.postcode}` : "",
      bookings: summaries,
      paidNowCents: summaries.reduce((sum, booking) => sum + booking.paidCents, 0),
      dueInStoreCents: summaries.reduce((sum, booking) => sum + booking.outstandingCents, 0),
    }
  })
}

export function getBookingDetail(bookingId: Id) {
  return request((): BookingDetail => {
    const session = requireSession()
    const db = getDb()
    const booking = db.bookings.find((candidate) => candidate.id === bookingId)
    if (!booking) notFound("Booking")
    if (session.role === "client" || session.impersonatingClientId) {
      assertClientAccess(session, booking.clientId)
    } else {
      requireCapability("bookings.view")
      assertSiteAccess(session, booking.siteId)
    }
    const client = db.clients.find((candidate) => candidate.id === booking.clientId)
    const dog = db.dogs.find((candidate) => candidate.id === booking.dogId) ?? null
    const category = db.categories.find((candidate) => candidate.id === booking.categoryId)
    const variant = category?.variants.find((candidate) => candidate.id === booking.variantId)
    if (!client || (booking.dogId !== null && !dog) || !category || !variant) notFound("Booking details")

    return {
      summary: toBookingSummary(db, booking),
      booking,
      client,
      dog,
      category,
      variant,
      payments: db.payments
        .filter((payment) => payment.bookingId === booking.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      paymentMethod: db.paymentMethods.find((method) => method.clientId === booking.clientId) ?? null,
      groupBookings: db.bookings
        .filter((candidate) => candidate.groupId === booking.groupId && candidate.id !== booking.id)
        .map((candidate) => toBookingSummary(db, candidate)),
    }
  })
}
