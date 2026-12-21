import { ApiError, notFound, parseInput, request } from "@/lib/api/client"
import {
  AUTHENTICATION_FAILED_MESSAGE,
  createChallengeStore,
  declineReason,
  mockIntentId,
  needsAuthentication,
  nextPaymentId,
  resolveCard,
  saveCard,
  type CardChoice,
  type ChargeCard,
} from "@/lib/api/card-payments"
import { assertClientAccess, effectiveClientId, requireSession } from "@/lib/api/guards"
import { assertPackageOnSale } from "@/lib/api/package-categories"
import { quotePackageCoupon, redeemPackageCoupon } from "@/lib/api/package-coupons"
import { activeMembershipFor, dogOptions } from "@/lib/api/purchase-checkout"
import { addMonths, sydneyDateTime, weekday } from "@/lib/dates"
import { todaySydney } from "@/lib/format"
import { getDb, type MockDb } from "@/lib/mock/db"
import { canActAsClient } from "@/lib/permissions"
import { categoryIdForPackage, categoryIdForPlan, membershipStartDates } from "@/lib/purchases/rules"
import { readSession } from "@/lib/session"
import type { Id, Payment, PaymentType, PurchaseKind, Session } from "@/lib/types"
import {
  giftCardPurchaseSchema,
  membershipPurchaseSchema,
  packagePurchaseSchema,
  type GiftCardPurchaseInput,
  type MembershipPurchaseInput,
  type PackagePurchaseInput,
} from "@/lib/validation/purchases"

export type PurchaseResult = { outcome: "completed"; purchaseId: Id } | { outcome: "requires_action"; challengeId: string }

type PurchaseOrder =
  | { kind: "package"; input: PackagePurchaseInput }
  | { kind: "membership"; input: MembershipPurchaseInput }
  | { kind: "gift_card"; input: GiftCardPurchaseInput }

/** A validated order, ready to charge; `fulfil` creates the pass, membership or gift card. */
type PreparedOrder = {
  kind: PurchaseKind
  clientId: Id | null
  amountCents: number
  paymentType: PaymentType
  /** Memberships bill weekly, so the card must stay on file. */
  keepsCard: boolean
  /** Package coupon applied to this order; amountCents is already after the discount. */
  coupon?: { code: string; discountCents: number }
  fulfil: (db: MockDb, now: string) => Id
}

type PendingPurchase = { order: PurchaseOrder; clientId: Id | null; card: ChargeCard }

const pendingPurchases = createChallengeStore<PendingPurchase>("pi")

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

function newCode(db: MockDb, prefix: string) {
  const taken = new Set([...db.packagePasses, ...db.memberships, ...db.giftCards].map((item) => item.code))
  const digits = () => String(Math.floor(Math.random() * 10_000)).padStart(4, "0")
  let code = `${prefix}-${digits()}-${digits()}`
  while (taken.has(code)) code = `${prefix}-${digits()}-${digits()}`
  return code
}

function eligibleDog(db: MockDb, clientId: Id, categoryId: Id, dogId: Id, extraReason?: Parameters<typeof dogOptions>[3]) {
  const option = dogOptions(db, clientId, categoryId, extraReason).find((candidate) => candidate.dog.id === dogId)
  if (!option) fail("DOG_NOT_FOUND", "One of the chosen dogs is no longer on your account.")
  if (option.eligibility.status === "blocked") fail("DOG_NOT_ELIGIBLE", option.eligibility.reasons[0])
  return option.dog
}

function preparePackage(db: MockDb, input: PackagePurchaseInput): PreparedOrder {
  const values = parseInput(packagePurchaseSchema, input)
  const clientId = effectiveClientId(requireSession())
  const product = db.packageProducts.find((candidate) => candidate.id === values.productId) ?? notFound("Package")
  assertPackageOnSale(db, product)
  const dogIds = [...new Set(values.dogIds)]
  if (dogIds.length !== product.dogCount) {
    fail("VALIDATION_ERROR", `This package is for ${product.dogCount} dog${product.dogCount === 1 ? "" : "s"}.`)
  }
  dogIds.forEach((dogId) => eligibleDog(db, clientId, categoryIdForPackage(product), dogId))
  const couponCode = values.couponCode?.trim()
  const applied = couponCode ? quotePackageCoupon(db, clientId, product, couponCode) : null
  return {
    kind: "package",
    clientId,
    amountCents: applied ? applied.quote.totalCents : product.priceCents,
    paymentType: "package",
    keepsCard: false,
    coupon: applied ? { code: applied.quote.code, discountCents: applied.quote.discountCents } : undefined,
    fulfil: (target, now) => {
      if (applied) redeemPackageCoupon(target, applied.coupon.id, clientId)
      const pass = {
        id: `pass-live-${target.packagePasses.length + 1}`,
        clientId,
        dogIds,
        productId: product.id,
        code: newCode(target, "PKG"),
        visitsTotal: product.visits,
        visitsUsed: 0,
        purchasedAt: now,
        expiresAt: sydneyDateTime(addMonths(todaySydney(), product.validityMonths), 23, 59),
        status: "active" as const,
      }
      target.packagePasses.push(pass)
      return pass.id
    },
  }
}

function prepareMembership(db: MockDb, input: MembershipPurchaseInput): PreparedOrder {
  const values = parseInput(membershipPurchaseSchema, input)
  const clientId = effectiveClientId(requireSession())
  const plan = db.membershipPlans.find((candidate) => candidate.id === values.planId) ?? notFound("Membership")
  const dog = eligibleDog(db, clientId, categoryIdForPlan(plan), values.dogId, (candidate) =>
    activeMembershipFor(db, candidate.id) ? `${candidate.name} already has a membership.` : null
  )
  if (!membershipStartDates(todaySydney()).includes(values.startDate)) {
    fail("VALIDATION_ERROR", "Choose a start date in the next two weeks.")
  }
  return {
    kind: "membership",
    clientId,
    amountCents: plan.setupFeeCents,
    paymentType: "membership_setup",
    keepsCard: true,
    fulfil: (target) => {
      const membership = {
        id: `membership-live-${target.memberships.length + 1}`,
        clientId,
        dogIds: [dog.id],
        planId: plan.id,
        code: newCode(target, "MEM"),
        joinedAt: sydneyDateTime(values.startDate, 7),
        resetWeekday: weekday(values.startDate),
        visitsUsedThisWeek: 0,
        status: "active" as const,
        nextChargeAt: sydneyDateTime(values.startDate, 6),
        pauseRequest: null,
      }
      target.memberships.push(membership)
      return membership.id
    },
  }
}

/** Signed-in buyers are recorded as the purchaser; guests give their own name and email. */
function prepareGiftCard(db: MockDb, input: GiftCardPurchaseInput): PreparedOrder {
  const session = readSession()
  const clientId = session && canActAsClient(session) ? effectiveClientId(session) : null
  const client = clientId ? (db.clients.find((candidate) => candidate.id === clientId) ?? notFound("Client")) : null
  const values = parseInput(
    giftCardPurchaseSchema,
    client ? { ...input, purchaserName: `${client.firstName} ${client.lastName}`, purchaserEmail: client.email } : input
  )
  const product = db.giftCardProducts.find((candidate) => candidate.id === values.productId) ?? notFound("Gift card")
  return {
    kind: "gift_card",
    clientId,
    amountCents: product.amountCents,
    paymentType: "gift_card",
    keepsCard: false,
    fulfil: (target, now) => {
      const giftCard = {
        id: `giftcard-live-${target.giftCards.length + 1}`,
        code: newCode(target, "GC"),
        amountCents: product.amountCents,
        balanceCents: product.amountCents,
        purchaserClientId: clientId,
        purchaserName: values.purchaserName,
        purchaserEmail: values.purchaserEmail,
        recipientName: values.recipientName,
        recipientEmail: values.recipientEmail,
        message: values.message,
        redeemedByClientId: null,
        createdAt: now,
      }
      target.giftCards.push(giftCard)
      return giftCard.id
    },
  }
}

function prepare(db: MockDb, order: PurchaseOrder): PreparedOrder {
  if (order.kind === "package") return preparePackage(db, order.input)
  if (order.kind === "membership") return prepareMembership(db, order.input)
  return prepareGiftCard(db, order.input)
}

function paymentFor(db: MockDb, prepared: PreparedOrder, session: Session | null, failureReason: string | null): Payment {
  const free = prepared.amountCents === 0
  return {
    id: nextPaymentId(db),
    clientId: prepared.clientId,
    bookingId: null,
    type: prepared.paymentType,
    status: failureReason ? "failed" : "succeeded",
    channel: "online",
    amountCents: prepared.amountCents,
    stripePaymentIntentId: free ? null : mockIntentId(),
    createdBy: session?.userId ?? null,
    createdAt: new Date().toISOString(),
    failureReason,
    ...(prepared.coupon ? { note: `Coupon ${prepared.coupon.code}` } : {}),
  }
}

/** `card` is null only when a coupon brings the total to $0, so nothing is charged. */
function complete(db: MockDb, prepared: PreparedOrder, card: ChargeCard | null): PurchaseResult {
  const now = new Date().toISOString()
  const payment = paymentFor(db, prepared, readSession(), null)
  db.payments.push(payment)
  if (card) saveCard(db, prepared.clientId, card)
  const purchase = {
    id: `purchase-${crypto.randomUUID()}`,
    kind: prepared.kind,
    clientId: prepared.clientId,
    referenceId: prepared.fulfil(db, now),
    paymentId: payment.id,
    amountCents: prepared.amountCents,
    createdAt: now,
    couponCode: prepared.coupon?.code ?? null,
    discountCents: prepared.coupon?.discountCents ?? 0,
  }
  db.purchases.push(purchase)
  return { outcome: "completed", purchaseId: purchase.id }
}

function checkout(order: PurchaseOrder, cardChoice: CardChoice | null) {
  return request((): PurchaseResult => {
    const db = getDb()
    const prepared = prepare(db, order)
    if (prepared.amountCents === 0 && prepared.coupon) return complete(db, prepared, null)
    if (!cardChoice) fail("CARD_REQUIRED", "Add a card to finish your purchase.")
    const resolved = resolveCard(db, prepared.clientId, cardChoice)
    const card: ChargeCard = prepared.keepsCard && resolved.kind === "new" ? { ...resolved, save: true } : resolved
    const decline = declineReason(card)
    if (decline) {
      db.payments.push(paymentFor(db, prepared, readSession(), decline))
      fail("PAYMENT_DECLINED", decline)
    }
    if (needsAuthentication(card)) {
      return { outcome: "requires_action", challengeId: pendingPurchases.hold({ order, clientId: prepared.clientId, card }) }
    }
    return complete(db, prepared, card)
  })
}

export function purchasePackage(input: PackagePurchaseInput, card: CardChoice | null) {
  return checkout({ kind: "package", input }, card)
}

export function purchaseMembership(input: MembershipPurchaseInput, card: CardChoice | null) {
  return checkout({ kind: "membership", input }, card)
}

export function purchaseGiftCard(input: GiftCardPurchaseInput, card: CardChoice | null) {
  return checkout({ kind: "gift_card", input }, card)
}

/** Re-validates the order, since eligibility may have changed while the bank verified the card. */
export function completePurchaseAuthentication(challengeId: string, approved: boolean) {
  return request((): PurchaseResult => {
    const db = getDb()
    const pending = pendingPurchases.take(challengeId, (payload) => {
      if (payload.clientId) assertClientAccess(requireSession(), payload.clientId)
    })
    const prepared = prepare(db, pending.order)
    if (!approved) {
      db.payments.push(paymentFor(db, prepared, readSession(), AUTHENTICATION_FAILED_MESSAGE))
      fail("AUTHENTICATION_FAILED", AUTHENTICATION_FAILED_MESSAGE)
    }
    return complete(db, prepared, pending.card)
  })
}
