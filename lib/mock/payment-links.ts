import { bookingOutstandingCents } from "@/lib/booking-math"
import { addDays, sydneyDateTime } from "@/lib/dates"
import { MOCK_TODAY } from "@/lib/mock/dates"
import type { Booking, Payment, PaymentLink } from "@/lib/types"

/** Stable tokens so the pay-balance page can be opened without hunting for an id. */
export const DEMO_PAYMENT_TOKENS = {
  payable: "pay-valid",
  expired: "pay-expired",
  settled: "pay-settled",
} as const

export function generatePaymentLinks(bookings: Booking[], payments: Payment[]): PaymentLink[] {
  const payable = bookings.find(
    (booking) => booking.status !== "cancelled" && bookingOutstandingCents(booking, payments) > 0
  )
  const settled = bookings.find(
    (booking) => booking.status === "completed" && bookingOutstandingCents(booking, payments) === 0
  )
  const links: PaymentLink[] = []
  if (payable) {
    links.push({
      token: DEMO_PAYMENT_TOKENS.payable,
      bookingId: payable.id,
      clientId: payable.clientId,
      expiresAt: sydneyDateTime(addDays(MOCK_TODAY, 14), 23, 59),
    })
    links.push({
      token: DEMO_PAYMENT_TOKENS.expired,
      bookingId: payable.id,
      clientId: payable.clientId,
      expiresAt: sydneyDateTime(addDays(MOCK_TODAY, -2), 23, 59),
    })
  }
  if (settled) {
    links.push({
      token: DEMO_PAYMENT_TOKENS.settled,
      bookingId: settled.id,
      clientId: settled.clientId,
      expiresAt: sydneyDateTime(addDays(MOCK_TODAY, 14), 23, 59),
    })
  }
  return links
}
