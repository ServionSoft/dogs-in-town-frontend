import { ApiError, notFound, parseInput } from "@/lib/api/client"
import { currentTermsVersion } from "@/lib/booking/consents"
import type { MockDb } from "@/lib/mock/db"
import type { CardOutcome } from "@/lib/mock/test-cards"
import { readHostedPaymentMethod } from "@/lib/payments/mock-stripe"
import type { Id, PaymentMethod } from "@/lib/types"
import { hostedPaymentSchema } from "@/lib/validation/payment"

export type CardChoice =
  | { kind: "saved"; paymentMethodId: Id }
  | { kind: "hosted"; token: string; save: boolean }

export type ChargeCard =
  | { kind: "saved"; method: PaymentMethod }
  | { kind: "new"; brand: PaymentMethod["brand"]; last4: string; expMonth: number; expYear: number; save: boolean; outcome: CardOutcome }

export type SavedCard = { id: Id; brand: PaymentMethod["brand"]; last4: string; expMonth: number; expYear: number }

const DECLINE_MESSAGES: Partial<Record<CardOutcome, string>> = {
  declined: "Your card was declined. Try another card.",
  insufficient_funds: "Your card has insufficient funds. Try another card.",
}

export const AUTHENTICATION_FAILED_MESSAGE = "Your bank couldn't verify this payment. Try again or use another card."

export function nextPaymentId(db: MockDb) {
  return `pay-${String(db.payments.length + 1).padStart(4, "0")}`
}

export function mockIntentId() {
  return `pi_mock_${Date.now()}${Math.floor(Math.random() * 1000)}`
}

export function savedCardsFor(db: MockDb, clientId: Id | null): SavedCard[] {
  if (!clientId) return []
  return db.paymentMethods
    .filter((method) => method.clientId === clientId)
    .map(({ id, brand, last4, expMonth, expYear }) => ({ id, brand, last4, expMonth, expYear }))
}

/** Saved cards are only usable by their owner. A new card arrives as a hosted token, never as card data. */
export function resolveCard(db: MockDb, clientId: Id | null, card: CardChoice): ChargeCard {
  if (card.kind === "saved") {
    const method = clientId
      ? db.paymentMethods.find((candidate) => candidate.id === card.paymentMethodId && candidate.clientId === clientId)
      : undefined
    if (!method) notFound("Saved card")
    return { kind: "saved", method }
  }
  const values = parseInput(hostedPaymentSchema, card)
  const hosted = readHostedPaymentMethod(values.token)
  if (!hosted) throw new ApiError("PAYMENT_METHOD_EXPIRED", "That payment method has expired. Confirm it again.")
  return {
    kind: "new",
    brand: hosted.brand,
    last4: hosted.last4,
    expMonth: hosted.expMonth,
    expYear: hosted.expYear,
    save: values.save && clientId !== null,
    outcome: hosted.outcome,
  }
}

/** The decline reason for a new payment method, or null when the charge can go ahead. */
export function declineReason(card: ChargeCard) {
  return card.kind === "new" ? (DECLINE_MESSAGES[card.outcome] ?? null) : null
}

export function needsAuthentication(card: ChargeCard) {
  return card.kind === "new" && card.outcome === "requires_action"
}

export function saveCard(db: MockDb, clientId: Id | null, card: ChargeCard) {
  if (!clientId || card.kind !== "new" || !card.save) return
  const now = new Date().toISOString()
  db.paymentMethods.push({
    id: `pm-live-${Date.now()}`,
    clientId,
    stripePaymentMethodId: `pm_mock_${Date.now()}`,
    brand: card.brand,
    last4: card.last4,
    expMonth: card.expMonth,
    expYear: card.expYear,
    isDefault: !db.paymentMethods.some((method) => method.clientId === clientId),
    consentVersion: currentTermsVersion(),
    consentAt: now,
  })
}

/** 3D Secure challenges waiting for the payer; in production Stripe holds this state. */
export function createChallengeStore<T>(prefix: string) {
  const pending = new Map<string, T>()
  return {
    hold(payload: T) {
      const challengeId = `${prefix}_mock_${Date.now()}${Math.floor(Math.random() * 1000)}`
      pending.set(challengeId, payload)
      return challengeId
    },
    /** `authorize` runs before the challenge is consumed, so another user can't cancel it. */
    take(challengeId: string, authorize: (payload: T) => void): T {
      const payload = pending.get(challengeId)
      if (!payload) throw new ApiError("CHALLENGE_EXPIRED", "This verification has expired. Please pay again.")
      authorize(payload)
      pending.delete(challengeId)
      return payload
    },
  }
}
