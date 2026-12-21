import { notFound, request } from "@/lib/api/client"
import { savedCardsFor, type SavedCard } from "@/lib/api/card-payments"
import { assertClientAccess, effectiveClientId, requireSession } from "@/lib/api/guards"
import { assertPackageOnSale } from "@/lib/api/package-categories"
import { dogEligibility, type DogEligibility } from "@/lib/booking/eligibility"
import { formatDate, formatDateLong, formatMoney, formatWeekday, todaySydney, toSydneyDate } from "@/lib/format"
import { getDb, type MockDb } from "@/lib/mock/db"
import { membershipRules, MEMBERSHIP_PLAN_LABELS, packageRules } from "@/lib/mock/products"
import { canActAsClient } from "@/lib/permissions"
import { categoryIdForPackage, categoryIdForPlan, membershipStartDates } from "@/lib/purchases/rules"
import { readSession } from "@/lib/session"
import type {
  Client,
  Dog,
  GiftCardProduct,
  Id,
  IsoDate,
  IsoDateTime,
  MembershipPlan,
  PackageProduct,
  PurchaseKind,
} from "@/lib/types"

export type DogOption = { dog: Dog; eligibility: DogEligibility }

export type PackageCheckout = { product: PackageProduct; dogs: DogOption[]; rules: string[]; savedCards: SavedCard[] }

export type MembershipCheckout = {
  plan: MembershipPlan
  planLabel: string
  dogs: DogOption[]
  startDates: IsoDate[]
  rules: string[]
  savedCards: SavedCard[]
}

export type GiftCardCheckout = {
  products: GiftCardProduct[]
  /** Null when the buyer isn't signed in; they enter their own details instead. */
  purchaser: { name: string; email: string } | null
  savedCards: SavedCard[]
}

export type PurchaseReceipt = {
  id: Id
  kind: PurchaseKind
  title: string
  code: string
  amountCents: number
  createdAt: IsoDateTime
  details: { label: string; value: string }[]
  howToUse: string[]
}

function clientOf(db: MockDb, clientId: Id): Client {
  return db.clients.find((candidate) => candidate.id === clientId) ?? notFound("Client")
}

/** Dogs the client could buy for, using the booking rules of the service the purchase covers. */
export function dogOptions(db: MockDb, clientId: Id, categoryId: Id, extraReason?: (dog: Dog) => string | null): DogOption[] {
  const category = db.categories.find((candidate) => candidate.id === categoryId) ?? notFound("Service")
  const today = todaySydney()
  return db.dogs
    .filter((dog) => dog.clientId === clientId)
    .map((dog) => {
      const eligibility = dogEligibility(category, dog, today)
      const reason = extraReason?.(dog)
      return reason ? { dog, eligibility: { status: "blocked", reasons: [reason, ...eligibility.reasons] } } : { dog, eligibility }
    })
}

export function activeMembershipFor(db: MockDb, dogId: Id) {
  return db.memberships.find(
    (membership) => membership.dogIds.includes(dogId) && membership.status !== "cancelled"
  )
}

export function getPackageCheckout(productId: Id) {
  return request((): PackageCheckout => {
    const db = getDb()
    const clientId = effectiveClientId(requireSession())
    const product = db.packageProducts.find((candidate) => candidate.id === productId) ?? notFound("Package")
    assertPackageOnSale(db, product)
    return {
      product,
      dogs: dogOptions(db, clientId, categoryIdForPackage(product)),
      rules: packageRules(db.rules),
      savedCards: savedCardsFor(db, clientId),
    }
  })
}

export function getMembershipCheckout(planId: Id) {
  return request((): MembershipCheckout => {
    const db = getDb()
    const clientId = effectiveClientId(requireSession())
    const plan = db.membershipPlans.find((candidate) => candidate.id === planId) ?? notFound("Membership")
    return {
      plan,
      planLabel: MEMBERSHIP_PLAN_LABELS[plan.planType],
      dogs: dogOptions(db, clientId, categoryIdForPlan(plan), (dog) =>
        activeMembershipFor(db, dog.id) ? `${dog.name} already has a membership.` : null
      ),
      startDates: membershipStartDates(todaySydney()),
      rules: membershipRules(db.rules),
      savedCards: savedCardsFor(db, clientId),
    }
  })
}

/** Open to guests: anyone can buy a gift card. */
export function getGiftCardCheckout() {
  return request((): GiftCardCheckout => {
    const db = getDb()
    const session = readSession()
    const clientId = session && canActAsClient(session) ? effectiveClientId(session) : null
    const client = clientId ? clientOf(db, clientId) : null
    return {
      products: db.giftCardProducts,
      purchaser: client ? { name: `${client.firstName} ${client.lastName}`, email: client.email } : null,
      savedCards: savedCardsFor(db, clientId),
    }
  })
}

function receiptFor(db: MockDb, kind: PurchaseKind, referenceId: Id) {
  if (kind === "package") {
    const pass = db.packagePasses.find((candidate) => candidate.id === referenceId) ?? notFound("Package")
    const product = db.packageProducts.find((candidate) => candidate.id === pass.productId)
    return {
      title: product?.name ?? "Package",
      code: pass.code,
      details: [
        { label: "Visits", value: String(pass.visitsTotal) },
        { label: "Dogs", value: dogNames(db, pass.dogIds) },
        { label: "Use by", value: formatDate(pass.expiresAt) },
      ],
      howToUse: [
        "Book Playcare or Adventures as usual.",
        "At payment, choose this package and the visit is covered.",
        "Final sale. Expiry is extended only with a vet certificate.",
      ],
    }
  }
  if (kind === "membership") {
    const membership = db.memberships.find((candidate) => candidate.id === referenceId) ?? notFound("Membership")
    const plan = db.membershipPlans.find((candidate) => candidate.id === membership.planId)
    return {
      title: plan?.name ?? "Membership",
      code: membership.code,
      details: [
        { label: "Dog", value: dogNames(db, membership.dogIds) },
        { label: "Starts", value: formatDateLong(toSydneyDate(membership.joinedAt)) },
        { label: "First weekly charge", value: membership.nextChargeAt ? formatDate(membership.nextChargeAt) : "—" },
      ],
      howToUse: [
        `Your ${plan?.visitsPerWeek ?? ""} weekly visit allowance resets every ${formatWeekday(membership.joinedAt)}.`,
        "Book as usual and choose your membership at payment.",
        "Change plan or request a pause from your account.",
      ],
    }
  }
  const giftCard = db.giftCards.find((candidate) => candidate.id === referenceId) ?? notFound("Gift card")
  return {
    title: "Gift card",
    code: giftCard.code,
    details: [
      { label: "For", value: `${giftCard.recipientName} (${giftCard.recipientEmail})` },
      { label: "From", value: giftCard.purchaserName },
      ...(giftCard.message ? [{ label: "Message", value: giftCard.message }] : []),
    ],
    howToUse: [
      "We've emailed the code to the recipient.",
      "They add it to their wallet from their account and spend it on any service.",
    ],
  }
}

function dogNames(db: MockDb, dogIds: Id[]) {
  return dogIds.map((dogId) => db.dogs.find((dog) => dog.id === dogId)?.name ?? "Unknown dog").join(", ")
}

/** Guest gift card receipts are reached by their unguessable purchase id, like an emailed link. */
export function getPurchaseReceipt(purchaseId: Id) {
  return request((): PurchaseReceipt => {
    const db = getDb()
    const purchase = db.purchases.find((candidate) => candidate.id === purchaseId) ?? notFound("Purchase")
    if (purchase.clientId) assertClientAccess(requireSession(), purchase.clientId)
    const receipt = receiptFor(db, purchase.kind, purchase.referenceId)
    const couponLine = purchase.couponCode
      ? [{ label: "Coupon", value: `${purchase.couponCode} (−${formatMoney(purchase.discountCents ?? 0)})` }]
      : []
    return {
      id: purchase.id,
      kind: purchase.kind,
      amountCents: purchase.amountCents,
      createdAt: purchase.createdAt,
      ...receipt,
      details: [...receipt.details, ...couponLine],
    }
  })
}
