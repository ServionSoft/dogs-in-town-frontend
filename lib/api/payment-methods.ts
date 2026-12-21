import { ApiError, notFound, request } from "@/lib/api/client"
import {
  createChallengeStore,
  declineReason,
  needsAuthentication,
  resolveCard,
  saveCard,
  type CardChoice,
  type ChargeCard,
} from "@/lib/api/card-payments"
import { effectiveClientId, requireSession } from "@/lib/api/guards"
import { getDb } from "@/lib/mock/db"
import type { Id } from "@/lib/types"

type PendingReplace = { clientId: Id; removeId: Id; card: ChargeCard }

const pendingReplacements = createChallengeStore<PendingReplace>("pm")

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

function myId() {
  return effectiveClientId(requireSession())
}

function billsACard(clientId: Id) {
  return getDb().memberships.some((membership) => membership.clientId === clientId && membership.status !== "cancelled")
}

export function removePaymentMethod(methodId: Id) {
  return request(() => {
    const clientId = myId()
    const db = getDb()
    const mine = db.paymentMethods.filter((method) => method.clientId === clientId)
    const method = mine.find((candidate) => candidate.id === methodId)
    if (!method) notFound("Saved card")
    if (mine.length === 1 && billsACard(clientId)) {
      fail("CARD_REQUIRED", "Your membership bills this card. Add another card before removing it.")
    }
    db.paymentMethods = db.paymentMethods.filter((candidate) => candidate.id !== method.id)
    return { removed: true }
  })
}

function swap(clientId: Id, removeId: Id, card: ChargeCard) {
  if (card.kind !== "new") fail("VALIDATION_ERROR", "Confirm a new payment method.")
  const db = getDb()
  saveCard(db, clientId, { ...card, save: true })
  db.paymentMethods = db.paymentMethods.filter((method) => method.id !== removeId)
}

/** Replaces one saved card. A new card that asks for 3D Secure finishes in `completeCardReplacement`. */
export function replacePaymentMethod(methodId: Id, cardChoice: CardChoice) {
  return request(() => {
    const clientId = myId()
    const db = getDb()
    const method = db.paymentMethods.find((candidate) => candidate.id === methodId && candidate.clientId === clientId)
    if (!method) notFound("Saved card")
    if (cardChoice.kind !== "hosted") fail("VALIDATION_ERROR", "Confirm a new payment method.")
    const card = resolveCard(db, clientId, { ...cardChoice, save: true })
    const decline = declineReason(card)
    if (decline) fail("PAYMENT_DECLINED", decline)
    if (needsAuthentication(card)) {
      return { outcome: "requires_action" as const, challengeId: pendingReplacements.hold({ clientId, removeId: methodId, card }) }
    }
    swap(clientId, methodId, card)
    return { outcome: "completed" as const }
  })
}

export function completeCardReplacement(challengeId: string, approved: boolean) {
  return request(() => {
    const clientId = myId()
    const pending = pendingReplacements.take(challengeId, (payload) => {
      if (payload.clientId !== clientId) fail("FORBIDDEN", "You do not have permission to do that.")
    })
    if (!approved) fail("AUTHENTICATION_FAILED", "Your bank couldn't verify this card. Try another.")
    swap(clientId, pending.removeId, pending.card)
    return { outcome: "completed" as const }
  })
}
