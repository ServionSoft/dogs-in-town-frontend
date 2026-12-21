import { notFound, request } from "@/lib/api/client"
import { savedCardsFor, type SavedCard } from "@/lib/api/card-payments"
import {
  answersOf,
  extraOptions,
  extrasAreOpen,
  nextStaffStatus,
  openStaffBooking,
  type StaffExtraOption,
} from "@/lib/api/staff-bookings"
import { bandForWeight, bookingOutstandingCents, bookingPaidCents } from "@/lib/booking-math"
import { formatAttendees } from "@/lib/format"
import type { BookingSource, BookingStatus, Dog, Id, IsoDateTime } from "@/lib/types"

export type StaffBookingDetail = {
  id: Id
  reference: string
  status: BookingStatus
  source: BookingSource
  startAt: IsoDateTime
  endAt: IsoDateTime
  categoryName: string
  variantName: string
  client: { name: string; email: string; phone: string }
  dog: {
    name: string
    breed: string
    weightKg: number
    weightBand: string | null
    photoUrl: string | null
    haircutNotes: string
    flags: { type: Dog["flags"][number]["type"]; label: string }[]
  } | null
  attendeesLabel: string | null
  answers: { label: string; value: string }[]
  lines: { label: string; cents: number }[]
  payments: {
    id: Id
    type: string
    status: "succeeded" | "failed" | "requires_action" | "pending" | "refunded"
    amountCents: number
    createdAt: IsoDateTime
    failureReason: string | null
    note: string | null
  }[]
  paidCents: number
  outstandingCents: number
  card: { brand: SavedCard["brand"]; last4: string } | null
  savedCards: SavedCard[]
  extraOptions: StaffExtraOption[]
  nextStatus: BookingStatus | null
  extraChargeFlagged: boolean
  haircutPhotoUrl: string | null
  haircutPhotoName: string | null
}

export function getStaffBooking(bookingId: Id) {
  return request((): StaffBookingDetail => {
    const { db, booking } = openStaffBooking("bookings.view", bookingId)
    const category = db.categories.find((candidate) => candidate.id === booking.categoryId)
    const client = db.clients.find((candidate) => candidate.id === booking.clientId)
    if (!category || !client) notFound("Booking")
    const variant = category.variants.find((candidate) => candidate.id === booking.variantId)
    const dog = booking.dogId ? db.dogs.find((candidate) => candidate.id === booking.dogId) : undefined
    const methods = db.paymentMethods.filter((method) => method.clientId === booking.clientId)
    const card = methods.find((method) => method.isDefault) ?? methods[0] ?? null
    const discountLabel = booking.couponCode
      ? `Coupon ${booking.couponCode}`
      : booking.passRedemptionId
        ? "Pass or membership"
        : "Discount"
    return {
      id: booking.id,
      reference: booking.reference,
      status: booking.status,
      source: booking.source,
      startAt: booking.startAt,
      endAt: booking.endAt,
      categoryName: category.name,
      variantName: variant?.name ?? category.name,
      client: { name: `${client.firstName} ${client.lastName}`, email: client.email, phone: client.phone },
      dog: dog
        ? {
            name: dog.name,
            breed: dog.breed,
            weightKg: dog.weightKg,
            weightBand: category.weightBands.length ? bandForWeight(category.weightBands, dog.weightKg).label : null,
            photoUrl: dog.photoUrl,
            haircutNotes: dog.haircutNotes,
            flags: dog.flags,
          }
        : null,
      attendeesLabel: dog ? null : formatAttendees(booking.attendees),
      answers: answersOf(booking),
      lines: [
        { label: category.name, cents: booking.priceCents },
        ...(booking.discountCents > 0 ? [{ label: discountLabel, cents: -booking.discountCents }] : []),
        ...booking.addOns.map((addOn) => ({ label: addOn.name, cents: addOn.priceCents })),
        ...booking.extras.map((extra) => ({ label: extra.label, cents: extra.priceCents })),
      ],
      payments: db.payments
        .filter((payment) => payment.bookingId === booking.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((payment) => ({
          id: payment.id,
          type: payment.type,
          status: payment.status,
          amountCents: payment.amountCents,
          createdAt: payment.createdAt,
          failureReason: payment.failureReason,
          note: payment.note ?? null,
        })),
      paidCents: bookingPaidCents(booking, db.payments),
      outstandingCents: bookingOutstandingCents(booking, db.payments),
      card: card ? { brand: card.brand, last4: card.last4 } : null,
      savedCards: savedCardsFor(db, booking.clientId),
      extraOptions: extrasAreOpen(booking.status) ? extraOptions(db, booking, category, dog) : [],
      nextStatus: nextStaffStatus(booking.status),
      extraChargeFlagged: booking.extraChargeFlagged,
      haircutPhotoUrl: booking.haircutPhotoUrl,
      haircutPhotoName: booking.haircutPhotoName,
    }
  })
}
