import { addDays } from "@/lib/dates"
import type { Cents, Id, IsoDate, MembershipPlan, PackageProduct } from "@/lib/types"

/** Members choose a joining day within this window; it sets the weekly reset and billing day. */
export const MEMBERSHIP_START_WINDOW_DAYS = 14
export const BILLING_PREVIEW_WEEKS = 4

/** Packages and memberships redeem against these services, so their booking rules decide eligibility. */
export function categoryIdForPackage(product: Pick<PackageProduct, "includesAdventure">): Id {
  return product.includesAdventure ? "adventures" : "playcare"
}

export function categoryIdForPlan(plan: Pick<MembershipPlan, "planType">): Id {
  return plan.planType.includes("adventure") ? "adventures" : "playcare"
}

export function membershipStartDates(today: IsoDate): IsoDate[] {
  return Array.from({ length: MEMBERSHIP_START_WINDOW_DAYS }, (_, index) => addDays(today, index + 1))
}

export type BillingCharge = { date: IsoDate; cents: Cents }

/** Setup fee today; the weekly price is charged on the joining day and every 7 days after. */
export function membershipBilling(plan: Pick<MembershipPlan, "setupFeeCents" | "weeklyPriceCents">, startDate: IsoDate) {
  return {
    dueTodayCents: plan.setupFeeCents,
    weeklyCents: plan.weeklyPriceCents,
    upcoming: Array.from(
      { length: BILLING_PREVIEW_WEEKS },
      (_, week): BillingCharge => ({ date: addDays(startDate, week * 7), cents: plan.weeklyPriceCents })
    ),
  }
}
