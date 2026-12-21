import { ApiError, parseInput, request } from "@/lib/api/client"
import {
  addOnOptions,
  resolveChoice,
  resolveDraft,
  resolveSelection,
  type AddOnOption,
  type ResolvedDraft,
} from "@/lib/api/booking-context"
import { savedCardsFor, type SavedCard } from "@/lib/api/card-payments"
import { walletBalance } from "@/lib/api/clients"
import { checkoutTotals, type CheckoutTotals, type Discount } from "@/lib/booking/checkout-totals"
import { isBanded, type BookingDraft } from "@/lib/booking/draft"
import { formSectionsFor, previousAnswers, type FormSection } from "@/lib/booking/forms"
import {
  membershipCovers,
  membershipVisitsLeft,
  passCovers,
  passVisitsLeft,
} from "@/lib/booking/redemption"
import { formatDate, todaySydney } from "@/lib/format"
import { getDb, type MockDb } from "@/lib/mock/db"
import type { Coupon, Id, Membership, PackagePass, PurchaseFlow } from "@/lib/types"
import { couponSchema } from "@/lib/validation/payment"

export type RedemptionKind = "pass" | "membership"

export type RedemptionOption = {
  kind: RedemptionKind
  id: Id
  label: string
  detail: string
  unavailableReason: string | null
}

export type CheckoutChoice = {
  redemption: { kind: RedemptionKind; id: Id } | null
  couponCode: string | null
  useWallet: boolean
}

export type { SavedCard }

export type CheckoutOptions = {
  flow: PurchaseFlow
  cardRequiredForBalance: boolean
  redemptions: RedemptionOption[]
  walletBalanceCents: number
  savedCards: SavedCard[]
}

export type PricedChoice = {
  totals: CheckoutTotals
  discount: Discount | null
  coupon: Coupon | null
  pass: PackagePass | null
  membership: Membership | null
}

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

export function getAddOnOptions(draft: BookingDraft) {
  return request((): AddOnOption[] => {
    const db = getDb()
    return addOnOptions(db, resolveChoice(db, draft))
  })
}

export function getDetailsForm(draft: BookingDraft) {
  return request((): FormSection[] => {
    const db = getDb()
    const { client, category, dogs } = resolveSelection(db, draft)
    return formSectionsFor(category, dogs, draft.formAnswers, previousAnswers(db, client.id, category.serviceLine))
  })
}

function redemptionOptions(db: MockDb, resolved: ResolvedDraft): RedemptionOption[] {
  const { category, variant, dogs, client, slots } = resolved
  if (!variant || isBanded(category)) return []
  const visits = slots.length
  const lastStart = slots[slots.length - 1].startAt
  const coversDogs = (dogIds: Id[]) => dogs.every((dog) => dogIds.includes(dog.id))

  const passes = db.packagePasses
    .filter((pass) => pass.clientId === client.id && pass.status === "active")
    .flatMap((pass) => {
      const product = db.packageProducts.find((candidate) => candidate.id === pass.productId)
      if (!product || !passCovers(product, category, variant)) return []
      const left = passVisitsLeft(pass)
      const unavailableReason = !coversDogs(pass.dogIds)
        ? "Not for the dogs in this booking"
        : left < visits
          ? `Only ${left} visit${left === 1 ? "" : "s"} left`
          : pass.expiresAt < lastStart
            ? `Expires ${formatDate(pass.expiresAt)}, before your last visit`
            : null
      return [{
        kind: "pass" as const,
        id: pass.id,
        label: product.name,
        detail: `${left} of ${pass.visitsTotal} visits left · expires ${formatDate(pass.expiresAt)}`,
        unavailableReason,
      }]
    })

  const memberships = db.memberships
    .filter((membership) => membership.clientId === client.id && membership.status === "active")
    .flatMap((membership) => {
      const plan = db.membershipPlans.find((candidate) => candidate.id === membership.planId)
      if (!plan || !membershipCovers(plan, category, variant)) return []
      const left = membershipVisitsLeft(membership, plan)
      const unavailableReason = !coversDogs(membership.dogIds)
        ? "Not for the dogs in this booking"
        : left < visits
          ? `${left} visit${left === 1 ? "" : "s"} left this week`
          : null
      return [{
        kind: "membership" as const,
        id: membership.id,
        label: plan.name,
        detail: `${left} of ${plan.visitsPerWeek} visits left this week`,
        unavailableReason,
      }]
    })

  return [...memberships, ...passes]
}

function resolveCoupon(db: MockDb, rawCode: string, resolved: ResolvedDraft): Coupon {
  const { code } = parseInput(couponSchema, { code: rawCode })
  const coupon = db.coupons.find((candidate) => candidate.code === code)
  if (!coupon) fail("COUPON_INVALID", "That coupon code isn't valid.")
  if (coupon.expiresOn && coupon.expiresOn < todaySydney()) {
    fail("COUPON_EXPIRED", `That coupon expired on ${formatDate(coupon.expiresOn)}.`)
  }
  if (coupon.categoryIds && !coupon.categoryIds.includes(resolved.category.id)) {
    fail("COUPON_NOT_APPLICABLE", `That coupon can't be used for ${resolved.category.name}.`)
  }
  return coupon
}

/** Shared by the payment preview and booking creation so both charge the same amount. */
export function priceChoice(db: MockDb, resolved: ResolvedDraft, choice: CheckoutChoice): PricedChoice {
  if (choice.redemption && choice.couponCode) fail("VALIDATION_ERROR", "Use either a coupon or a package, not both.")
  let discount: Discount | null = null
  let coupon: Coupon | null = null
  let pass: PackagePass | null = null
  let membership: Membership | null = null

  if (choice.couponCode) {
    coupon = resolveCoupon(db, choice.couponCode, resolved)
    discount = { label: `Coupon ${coupon.code}`, percentOff: coupon.percentOff }
  }
  if (choice.redemption) {
    const { kind, id } = choice.redemption
    const option = redemptionOptions(db, resolved).find((candidate) => candidate.kind === kind && candidate.id === id)
    if (!option || option.unavailableReason) {
      fail("REDEMPTION_UNAVAILABLE", option?.unavailableReason ?? "That package or membership can't be used here.")
    }
    pass = kind === "pass" ? (db.packagePasses.find((candidate) => candidate.id === id) ?? null) : null
    membership = kind === "membership" ? (db.memberships.find((candidate) => candidate.id === id) ?? null) : null
    discount = { label: kind === "pass" ? "Package visits" : "Membership visits", percentOff: 100 }
  }

  const wallet = choice.useWallet ? walletBalance(db, resolved.client.id) : 0
  return { totals: checkoutTotals(resolved.quote, discount, wallet), discount, coupon, pass, membership }
}

export function getCheckoutOptions(draft: BookingDraft) {
  return request((): CheckoutOptions => {
    const db = getDb()
    const resolved = resolveDraft(db, draft)
    return {
      flow: resolved.category.flow,
      cardRequiredForBalance: resolved.category.paymentMode === "deposit",
      redemptions: redemptionOptions(db, resolved),
      walletBalanceCents: Math.max(0, walletBalance(db, resolved.client.id)),
      savedCards: savedCardsFor(db, resolved.client.id),
    }
  })
}

export function previewCheckout(draft: BookingDraft, choice: CheckoutChoice) {
  return request((): CheckoutTotals => {
    const db = getDb()
    return priceChoice(db, resolveDraft(db, draft), choice).totals
  })
}
