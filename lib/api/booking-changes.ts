import { ApiError, forbidden, notFound, parseInput, request } from "@/lib/api/client"
import { recordAudit } from "@/lib/api/audit"
import { computeAvailability } from "@/lib/api/booking"
import { effectiveClientId, requireSession } from "@/lib/api/guards"
import { changeDecision } from "@/lib/booking/policy"
import { toSydneyDate } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import type { Booking, Id } from "@/lib/types"
import { rescheduleSchema } from "@/lib/validation/account"

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

function ownedBooking(bookingId: Id): Booking {
  const booking = getDb().bookings.find((candidate) => candidate.id === bookingId)
  if (!booking) notFound("Booking")
  if (booking.clientId !== effectiveClientId(requireSession())) forbidden()
  return booking
}

function assertChangeable(booking: Booking) {
  const decision = changeDecision(booking)
  if (!decision.allowed) fail("OUTSIDE_POLICY", decision.reason)
}

/** Cancels this visit only. A paid deposit is kept, as the terms say it is non-refundable. */
export function cancelMyBooking(bookingId: Id) {
  return request(() => {
    const session = requireSession()
    const booking = ownedBooking(bookingId)
    assertChangeable(booking)
    booking.status = "cancelled"
    recordAudit(session, {
      action: "booking.cancel",
      entityType: "booking",
      entityId: booking.id,
      summary: `Cancelled ${booking.reference}. The deposit was kept.`,
    })
    return { id: booking.id, reference: booking.reference }
  })
}

/** Moves this visit. Payments and the deposit stay on the same booking. */
export function rescheduleMyBooking(bookingId: Id, startAt: string) {
  return request(() => {
    const booking = ownedBooking(bookingId)
    assertChangeable(booking)
    const { startAt: nextStart } = parseInput(rescheduleSchema, { startAt })
    const db = getDb()
    const days = computeAvailability(db, {
      categoryId: booking.categoryId,
      variantId: booking.variantId,
      siteId: booking.siteId,
      dogCount: booking.attendees,
      dates: [toSydneyDate(nextStart)],
      ignoreBookingIds: [booking.id],
    })
    const slot = days[0]?.slots.find((candidate) => candidate.startAt === nextStart)
    if (!slot?.available) fail("SLOT_UNAVAILABLE", "That time is no longer available. Choose another.")

    const durationMs = new Date(booking.endAt).getTime() - new Date(booking.startAt).getTime()
    booking.startAt = nextStart
    booking.endAt = new Date(new Date(nextStart).getTime() + durationMs).toISOString()
    return { id: booking.id, startAt: booking.startAt }
  })
}
