import { ApiError, forbidden, request } from "@/lib/api/client"
import { recordAudit } from "@/lib/api/audit"
import {
  AUTHENTICATION_FAILED_MESSAGE,
  createChallengeStore,
  declineReason,
  mockIntentId,
  needsAuthentication,
  nextPaymentId,
  resolveCard,
  type CardChoice,
} from "@/lib/api/card-payments"
import { openStaffBooking } from "@/lib/api/staff-bookings"
import { requireCapability } from "@/lib/api/guards"
import { bookingOutstandingCents } from "@/lib/booking-math"
import { can } from "@/lib/permissions"
import { addDays, sydneyDateTime } from "@/lib/dates"
import { formatMoney, todaySydney } from "@/lib/format"
import type { MockDb } from "@/lib/mock/db"
import type { Booking, Id, PaymentStatus, Session } from "@/lib/types"

type PendingCharge = { bookingId: Id; staffId: Id }

const pendingCharges = createChallengeStore<PendingCharge>("chg")

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

function amountDue(booking: Booking, db: MockDb) {
  const amountCents = bookingOutstandingCents(booking, db.payments)
  if (amountCents <= 0) fail("NOTHING_TO_CHARGE", "This booking has nothing left to pay.")
  return amountCents
}

function chargeApproval(db: MockDb, bookingId: Id) {
  return db.approvals.find(
    (approval) =>
      approval.type === "charge_over_limit" &&
      approval.referenceId === bookingId &&
      approval.status === "approved" &&
      approval.proofFileName !== "used"
  )
}

function assertChargeAllowed(session: Session, db: MockDb, booking: Booking, amountCents: number) {
  const limit = db.rules.chargeLimitCents
  if (limit === null || amountCents <= limit || can(session.role, "payments.approve_over_limit")) return
  if (chargeApproval(db, booking.id)) return
  fail(
    "OVER_LIMIT",
    `This ${formatMoney(amountCents)} charge is over the ${formatMoney(limit)} staff limit. Ask a manager to approve it.`
  )
}

function consumeChargeApproval(db: MockDb, bookingId: Id) {
  const approval = chargeApproval(db, bookingId)
  if (approval) approval.proofFileName = "used"
}

function pushPayment(
  db: MockDb,
  booking: Booking,
  session: Session,
  amountCents: number,
  status: Extract<PaymentStatus, "succeeded" | "failed">,
  failureReason: string | null
) {
  db.payments.push({
    id: nextPaymentId(db),
    clientId: booking.clientId,
    bookingId: booking.id,
    type: "balance",
    status,
    channel: "back_office",
    amountCents,
    stripePaymentIntentId: mockIntentId(),
    createdBy: session.userId,
    createdAt: new Date().toISOString(),
    failureReason,
  })
}

/** Charges the calculated balance. The amount is never taken from the caller. */
export function chargeStaffBalance(bookingId: Id, cardChoice: CardChoice) {
  return request(() => {
    const { session, db, booking } = openStaffBooking("payments.charge_balance", bookingId)
    const amountCents = amountDue(booking, db)
    assertChargeAllowed(session, db, booking, amountCents)
    const card = resolveCard(
      db,
      booking.clientId,
      cardChoice.kind === "hosted" ? { ...cardChoice, save: false } : cardChoice
    )
    const decline = declineReason(card)
    if (decline) {
      pushPayment(db, booking, session, amountCents, "failed", decline)
      recordAudit(session, {
        action: "payment.charge_balance",
        entityType: "booking",
        entityId: booking.id,
        summary: `Charge of ${formatMoney(amountCents)} on ${booking.reference} was declined.`,
      })
      fail("PAYMENT_DECLINED", decline)
    }
    if (needsAuthentication(card)) {
      return {
        outcome: "requires_action" as const,
        challengeId: pendingCharges.hold({ bookingId: booking.id, staffId: session.userId }),
        amountCents,
      }
    }
    pushPayment(db, booking, session, amountCents, "succeeded", null)
    consumeChargeApproval(db, booking.id)
    recordAudit(session, {
      action: "payment.charge_balance",
      entityType: "booking",
      entityId: booking.id,
      summary: `Charged ${formatMoney(amountCents)} on ${booking.reference}.`,
    })
    return { outcome: "completed" as const, outstandingCents: bookingOutstandingCents(booking, db.payments) }
  })
}

export function completeStaffCharge(challengeId: string, approved: boolean) {
  return request(() => {
    const pending = pendingCharges.take(challengeId, (payload) => {
      const session = requireCapability("payments.charge_balance")
      if (payload.staffId !== session.userId) forbidden()
    })
    if (!approved) fail("AUTHENTICATION_FAILED", AUTHENTICATION_FAILED_MESSAGE)
    const { session, db, booking } = openStaffBooking("payments.charge_balance", pending.bookingId)
    const amountCents = bookingOutstandingCents(booking, db.payments)
    if (amountCents <= 0) return { outcome: "completed" as const, outstandingCents: 0 }
    assertChargeAllowed(session, db, booking, amountCents)
    pushPayment(db, booking, session, amountCents, "succeeded", null)
    consumeChargeApproval(db, booking.id)
    recordAudit(session, {
      action: "payment.charge_balance",
      entityType: "booking",
      entityId: booking.id,
      summary: `Charged ${formatMoney(amountCents)} on ${booking.reference}.`,
    })
    return { outcome: "completed" as const, outstandingCents: bookingOutstandingCents(booking, db.payments) }
  })
}

/** Asks a manager to allow one charge above the staff limit. */
export function requestChargeApproval(bookingId: Id) {
  return request(() => {
    const { session, db, booking } = openStaffBooking("payments.charge_balance", bookingId)
    const amountCents = amountDue(booking, db)
    const limit = db.rules.chargeLimitCents
    if (limit === null || amountCents <= limit || can(session.role, "payments.approve_over_limit")) {
      fail("VALIDATION_ERROR", "This charge does not need approval.")
    }
    const existing = db.approvals.find(
      (approval) => approval.type === "charge_over_limit" && approval.referenceId === booking.id && approval.status === "pending"
    )
    if (existing) return { id: existing.id }
    const approval = {
      id: `approval-live-${db.approvals.length + 1}`,
      type: "charge_over_limit" as const,
      clientId: booking.clientId,
      siteId: booking.siteId,
      referenceId: booking.id,
      reason: `${formatMoney(amountCents)} on ${booking.reference} is over the ${formatMoney(limit)} staff charge limit.`,
      proofFileName: "",
      status: "pending" as const,
      requestedAt: new Date().toISOString(),
      decidedBy: null,
      decidedAt: null,
    }
    db.approvals.push(approval)
    recordAudit(session, {
      action: "payment.charge_balance",
      entityType: "booking",
      entityId: booking.id,
      summary: approval.reason,
    })
    return { id: approval.id }
  })
}

/** A public /pay link for this booking. An unexpired link is reused. */
export function sendStaffPaymentLink(bookingId: Id) {
  return request(() => {
    const { db, booking } = openStaffBooking("payments.charge_balance", bookingId)
    amountDue(booking, db)
    const now = new Date().toISOString()
    const existing = db.paymentLinks.find((link) => link.bookingId === booking.id && link.expiresAt >= now)
    if (existing) return { path: `/pay/${existing.token}` }
    let token = `pay-${booking.id}`
    let suffix = db.paymentLinks.length + 1
    while (db.paymentLinks.some((link) => link.token === token)) {
      token = `pay-${booking.id}-${suffix}`
      suffix += 1
    }
    db.paymentLinks.push({
      token,
      bookingId: booking.id,
      clientId: booking.clientId,
      expiresAt: sydneyDateTime(addDays(todaySydney(), 14), 23, 59),
    })
    return { path: `/pay/${token}` }
  })
}
