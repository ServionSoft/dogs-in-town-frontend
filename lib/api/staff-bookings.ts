import { ApiError, forbidden, notFound, parseInput, request } from "@/lib/api/client"
import { recordAudit } from "@/lib/api/audit"
import { assertSiteAccess, requireCapability } from "@/lib/api/guards"
import { bandForWeight, bookingOutstandingCents } from "@/lib/booking-math"
import { addDays } from "@/lib/dates"
import { formatAttendees, toSydneyDate } from "@/lib/format"
import { getDb, type MockDb } from "@/lib/mock/db"
import { capacityForSite, occupancyStatus } from "@/lib/site-capacity"
import type { Capability } from "@/lib/permissions"
import type {
  Booking,
  BookingStatus,
  BookingSource,
  Dog,
  Id,
  IsoDate,
  IsoDateTime,
  ServiceCategory,
} from "@/lib/types"
import { staffDaySchema, staffExtraSchema, staffRangeSchema } from "@/lib/validation/staff"

/** Same-day extras can be added until the visit is finished. */
const OPEN_FOR_EXTRAS = new Set<BookingStatus>(["requested", "confirmed", "checked_in", "ready_for_pickup"])

const CHECK_IN_NEXT: Partial<Record<BookingStatus, BookingStatus>> = {
  confirmed: "checked_in",
  checked_in: "ready_for_pickup",
  ready_for_pickup: "completed",
}

/**
 * Grooming rules already price a flea procedure at $20 up to the standard band
 * and $30 for Large and above. Standard tops out at 20 kg.
 */
const FLEA_STANDARD = { id: "flea-standard", label: "Flea procedure (XS–Standard)", priceCents: 2000 }
const FLEA_LARGE = { id: "flea-large", label: "Flea procedure (Large)", priceCents: 3000 }

export type StaffBookingRow = {
  id: Id
  reference: string
  startAt: IsoDateTime
  endAt: IsoDateTime
  status: BookingStatus
  source: BookingSource
  dogName: string
  clientName: string
  categoryId: Id
  categoryName: string
  outstandingCents: number
}

export type StaffRequest = StaffBookingRow & {
  weightLabel: string | null
  answers: { label: string; value: string }[]
}

export type StaffToday = {
  date: IsoDate
  siteName: string
  arrivals: StaffBookingRow[]
  onSite: StaffBookingRow[]
  departures: StaffBookingRow[]
  requests: StaffBookingRow[]
  unpaid: StaffBookingRow[]
  capacity: {
    total: number
    booked: number
    remaining: number
    onSite: number
    status: "available" | "nearly_full" | "full" | "unknown"
  }
}

export type StaffExtraOption = {
  id: string
  label: string
  priceCents: number
  fromPrice: boolean
}

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

function activeSiteId(capability: Capability) {
  const session = requireCapability(capability)
  if (!session.activeSiteId) forbidden()
  assertSiteAccess(session, session.activeSiteId)
  return { session, siteId: session.activeSiteId }
}

/** A booking the signed-in staff member can act on at the site they have selected. */
export function openStaffBooking(capability: Capability, bookingId: Id) {
  const { session, siteId } = activeSiteId(capability)
  const db = getDb()
  const booking = db.bookings.find((candidate) => candidate.id === bookingId)
  if (!booking) notFound("Booking")
  if (booking.siteId !== siteId) forbidden()
  return { session, db, booking }
}

function startsOn(booking: Booking, date: IsoDate) {
  return toSydneyDate(booking.startAt) === date
}

function covers(booking: Booking, date: IsoDate) {
  const start = toSydneyDate(booking.startAt)
  const end = toSydneyDate(booking.endAt)
  return date >= start && date <= (end < start ? start : end)
}

function toRow(db: MockDb, booking: Booking): StaffBookingRow {
  const category = db.categories.find((candidate) => candidate.id === booking.categoryId)
  const client = db.clients.find((candidate) => candidate.id === booking.clientId)
  const dog = booking.dogId ? db.dogs.find((candidate) => candidate.id === booking.dogId) : undefined
  return {
    id: booking.id,
    reference: booking.reference,
    startAt: booking.startAt,
    endAt: booking.endAt,
    status: booking.status,
    source: booking.source,
    dogName: dog?.name ?? formatAttendees(booking.attendees),
    clientName: client ? `${client.firstName} ${client.lastName}` : "Client",
    categoryId: booking.categoryId,
    categoryName: category?.name ?? "Booking",
    outstandingCents: bookingOutstandingCents(booking, db.payments),
  }
}

function byStart(a: StaffBookingRow, b: StaffBookingRow) {
  return a.startAt.localeCompare(b.startAt)
}

export function answersOf(booking: Booking) {
  return Object.entries(booking.formAnswers)
    .filter(([, value]) => value.trim() !== "")
    .map(([label, value]) => ({ label, value }))
}

function weightLabel(category: ServiceCategory, dog: Dog | undefined) {
  if (!dog) return null
  if (category.weightBands.length === 0) return `${dog.weightKg} kg`
  const band = bandForWeight(category.weightBands, dog.weightKg)
  return `${band.label} · ${dog.weightKg} kg`
}

function daysApart(from: IsoDate, to: IsoDate) {
  let days = 0
  let cursor = from
  while (cursor < to) {
    cursor = addDays(cursor, 1)
    days += 1
    if (days > 6) return days
  }
  return days
}

export function extrasAreOpen(status: BookingStatus) {
  return OPEN_FOR_EXTRAS.has(status)
}

export function nextStaffStatus(status: BookingStatus) {
  return CHECK_IN_NEXT[status] ?? null
}

export function extraOptions(db: MockDb, booking: Booking, category: ServiceCategory, dog: Dog | undefined) {
  const taken = new Set([...booking.extras.map((extra) => extra.label), ...booking.addOns.map((addOn) => addOn.name)])
  const options: StaffExtraOption[] = db.addOns
    .filter((addOn) => addOn.paymentTiming === "in_store" && category.addOnIds.includes(addOn.id))
    .map((addOn) => ({ id: addOn.id, label: addOn.name, priceCents: addOn.priceCents, fromPrice: addOn.isFromPrice }))
  if (dog && category.serviceLine === "grooming") {
    const flea = dog.weightKg > 20 ? FLEA_LARGE : FLEA_STANDARD
    options.push({ ...flea, fromPrice: false })
  }
  return options.filter((option) => !taken.has(option.label))
}

export function getStaffToday(date: string) {
  return request((): StaffToday => {
    const { siteId } = activeSiteId("bookings.view")
    const { date: day } = parseInput(staffDaySchema, { date })
    const db = getDb()
    const site = db.sites.find((candidate) => candidate.id === siteId)
    const bookings = db.bookings.filter((booking) => booking.siteId === siteId)
    const rows = (match: (booking: Booking) => boolean) => bookings.filter(match).map((booking) => toRow(db, booking)).sort(byStart)
    const booked = bookings.filter(
      (booking) =>
        booking.status !== "cancelled" &&
        booking.status !== "no_show" &&
        booking.status !== "completed" &&
        covers(booking, day)
    ).length
    const onSite = bookings.filter((booking) => booking.status === "checked_in" && covers(booking, day)).length
    const total = capacityForSite(siteId)
    return {
      date: day,
      siteName: site?.name ?? "Site",
      capacity: {
        total,
        booked,
        remaining: Math.max(0, total - booked),
        onSite,
        status: occupancyStatus(booked, total),
      },
      arrivals: rows((booking) => booking.status === "confirmed" && startsOn(booking, day)),
      onSite: rows((booking) => booking.status === "checked_in" && covers(booking, day)),
      departures: rows((booking) => booking.status === "ready_for_pickup" && covers(booking, day)),
      requests: rows((booking) => booking.status === "requested" && startsOn(booking, day)),
      unpaid: rows(
        (booking) =>
          booking.status !== "cancelled" && booking.status !== "no_show" && covers(booking, day) && bookingOutstandingCents(booking, db.payments) > 0
      ),
    }
  })
}

export function listStaffRequests() {
  return request((): StaffRequest[] => {
    const { siteId } = activeSiteId("bookings.confirm")
    const db = getDb()
    return db.bookings
      .filter((booking) => {
        if (booking.siteId !== siteId || booking.status !== "requested") return false
        const category = db.categories.find((candidate) => candidate.id === booking.categoryId)
        return category?.flow === "request"
      })
      .sort((a, b) => a.startAt.localeCompare(b.startAt))
      .map((booking) => {
        const category = db.categories.find((candidate) => candidate.id === booking.categoryId) as ServiceCategory
        const dog = booking.dogId ? db.dogs.find((candidate) => candidate.id === booking.dogId) : undefined
        return { ...toRow(db, booking), weightLabel: weightLabel(category, dog), answers: answersOf(booking) }
      })
  })
}

export function listStaffBookings(input: { from: string; to: string; categoryId?: string }) {
  return request((): StaffBookingRow[] => {
    const { siteId } = activeSiteId("bookings.view")
    const { from, to, categoryId } = parseInput(staffRangeSchema, input)
    if (daysApart(from, to) > 6) fail("VALIDATION_ERROR", "Choose a day or a week.")
    const db = getDb()
    if (categoryId && !db.categories.some((category) => category.id === categoryId)) notFound("Service")
    return db.bookings
      .filter((booking) => {
        if (booking.siteId !== siteId) return false
        const start = toSydneyDate(booking.startAt)
        if (start < from || start > to) return false
        return !categoryId || booking.categoryId === categoryId
      })
      .sort((a, b) => a.startAt.localeCompare(b.startAt))
      .map((booking) => toRow(db, booking))
  })
}

export function confirmStaffBooking(bookingId: Id) {
  return request(() => {
    const { session, booking } = openStaffBooking("bookings.confirm", bookingId)
    if (booking.status !== "requested") fail("VALIDATION_ERROR", "Only a request can be confirmed.")
    booking.status = "confirmed"
    recordAudit(session, {
      action: "booking.confirm",
      entityType: "booking",
      entityId: booking.id,
      summary: `Confirmed ${booking.reference}. Client notified.`,
    })
    return { id: booking.id, status: booking.status, reference: booking.reference }
  })
}

export function declineStaffBooking(bookingId: Id) {
  return request(() => {
    const { session, booking } = openStaffBooking("bookings.confirm", bookingId)
    if (booking.status !== "requested") fail("VALIDATION_ERROR", "Only a request can be declined.")
    booking.status = "cancelled"
    recordAudit(session, {
      action: "booking.cancel",
      entityType: "booking",
      entityId: booking.id,
      summary: `Declined ${booking.reference}. The deposit was kept.`,
    })
    return { id: booking.id, status: booking.status }
  })
}

export function advanceStaffBooking(bookingId: Id) {
  return request(() => {
    const { booking } = openStaffBooking("bookings.check_in", bookingId)
    const next = CHECK_IN_NEXT[booking.status]
    if (!next) fail("VALIDATION_ERROR", "This booking can't move to the next step.")
    booking.status = next
    return { id: booking.id, status: booking.status }
  })
}

export function addStaffExtra(bookingId: Id, extraId: string) {
  return request(() => {
    const { session, db, booking } = openStaffBooking("bookings.add_extras", bookingId)
    const { extraId: chosen } = parseInput(staffExtraSchema, { extraId })
    if (!OPEN_FOR_EXTRAS.has(booking.status)) {
      fail("VALIDATION_ERROR", "Extras can be added before the visit is finished.")
    }
    const category = db.categories.find((candidate) => candidate.id === booking.categoryId)
    if (!category) notFound("Service")
    const dog = booking.dogId ? db.dogs.find((candidate) => candidate.id === booking.dogId) : undefined
    const option = extraOptions(db, booking, category, dog).find((candidate) => candidate.id === chosen)
    if (!option) notFound("Extra")
    booking.extras.push({
      id: `extra-${booking.id}-${booking.extras.length + 1}`,
      label: option.label,
      priceCents: option.priceCents,
      addedBy: session.userId,
      addedAt: new Date().toISOString(),
    })
    return { id: booking.id, outstandingCents: bookingOutstandingCents(booking, db.payments) }
  })
}
