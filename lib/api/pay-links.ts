import { ApiError, notFound, request } from "@/lib/api/client"
import {
  AUTHENTICATION_FAILED_MESSAGE,
  createChallengeStore,
  declineReason,
  mockIntentId,
  needsAuthentication,
  nextPaymentId,
  resolveCard,
  type CardChoice,
  type ChargeCard,
} from "@/lib/api/card-payments"
import { bookingOutstandingCents } from "@/lib/booking-math"
import { getDb } from "@/lib/mock/db"
import type { Booking } from "@/lib/types"

export type PayLinkView = {
  token: string
  state: "payable" | "expired" | "paid"
  title: string
  reference: string
  amountCents: number
}

type PendingPay = { token: string; card: ChargeCard }

const pendingPayments = createChallengeStore<PendingPay>("pay")

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

function linkBooking(token: string) {
  const db = getDb()
  const link = db.paymentLinks.find((candidate) => candidate.token === token)
  if (!link) notFound("Payment link")
  const booking = db.bookings.find((candidate) => candidate.id === link.bookingId)
  if (!booking) notFound("Payment link")
  return { link, booking, db }
}

function viewFor(token: string, booking: Booking, expired: boolean): PayLinkView {
  const db = getDb()
  const category = db.categories.find((candidate) => candidate.id === booking.categoryId)
  const amountCents = bookingOutstandingCents(booking, db.payments)
  const state = expired ? "expired" : amountCents === 0 ? "paid" : "payable"
  return { token, state, title: category?.name ?? "Booking", reference: booking.reference, amountCents }
}

/** Public: the token is the only credential, so no session is required. */
export function getPaymentLink(token: string) {
  return request((): PayLinkView => {
    const { link, booking } = linkBooking(token)
    return viewFor(token, booking, link.expiresAt < new Date().toISOString())
  })
}

function takePayment(token: string): PayLinkView {
  const { link, booking, db } = linkBooking(token)
  if (link.expiresAt < new Date().toISOString()) fail("LINK_EXPIRED", "This payment link has expired. Ask us for a new one.")
  const amountCents = bookingOutstandingCents(booking, db.payments)
  if (amountCents <= 0) return viewFor(token, booking, false)
  const now = new Date().toISOString()
  db.payments.push({
    id: nextPaymentId(db),
    clientId: booking.clientId,
    bookingId: booking.id,
    type: "balance",
    status: "succeeded",
    channel: "online",
    amountCents,
    stripePaymentIntentId: mockIntentId(),
    createdBy: null,
    createdAt: now,
    failureReason: null,
  })
  return viewFor(token, booking, false)
}

export function payByLink(token: string, cardChoice: CardChoice) {
  return request(() => {
    const { link, booking, db } = linkBooking(token)
    if (link.expiresAt < new Date().toISOString()) fail("LINK_EXPIRED", "This payment link has expired. Ask us for a new one.")
    if (bookingOutstandingCents(booking, db.payments) <= 0) return { outcome: "completed" as const, view: viewFor(token, booking, false) }
    if (cardChoice.kind !== "hosted") fail("CARD_REQUIRED", "Confirm a payment method to pay this link.")
    const card = resolveCard(db, null, { ...cardChoice, save: false })
    const decline = declineReason(card)
    if (decline) {
      db.payments.push({
        id: nextPaymentId(db),
        clientId: booking.clientId,
        bookingId: booking.id,
        type: "balance",
        status: "failed",
        channel: "online",
        amountCents: bookingOutstandingCents(booking, db.payments),
        stripePaymentIntentId: mockIntentId(),
        createdBy: null,
        createdAt: new Date().toISOString(),
        failureReason: decline,
      })
      fail("PAYMENT_DECLINED", decline)
    }
    if (needsAuthentication(card)) {
      return { outcome: "requires_action" as const, challengeId: pendingPayments.hold({ token, card }) }
    }
    return { outcome: "completed" as const, view: takePayment(token) }
  })
}

export function completePayLink(challengeId: string, approved: boolean) {
  return request(() => {
    const pending = pendingPayments.take(challengeId, () => undefined)
    if (!approved) fail("AUTHENTICATION_FAILED", AUTHENTICATION_FAILED_MESSAGE)
    return { outcome: "completed" as const, view: takePayment(pending.token) }
  })
}
