import { checkoutSummary } from "@/lib/booking-math"
import type { BookingQuote, QuoteLine } from "@/lib/booking/quote"
import type { Cents } from "@/lib/types"

export type Discount = { label: string; percentOff: number }

export type CheckoutTotals = {
  lines: QuoteLine[]
  discountCents: Cents
  walletAppliedCents: Cents
  fullPriceCents: Cents
  /** Charged to the card now, after discounts and wallet credit. */
  dueNowCents: Cents
  dueInStoreCents: Cents
}

/**
 * Discounts (coupon, package or membership visit) apply to the service price only;
 * add-ons are always charged. Wallet credit then reduces what is due now.
 */
export function checkoutTotals(quote: BookingQuote, discount: Discount | null, walletBalanceCents: Cents): CheckoutTotals {
  const discountCents = discount ? Math.round((quote.servicesCents * discount.percentOff) / 100) : 0
  const netServicesCents = quote.servicesCents - discountCents
  const depositCents = quote.depositCents === null ? null : Math.min(quote.depositCents, netServicesCents)
  const dueBeforeCredit = (depositCents ?? netServicesCents) + quote.addOnsNowCents
  const walletAppliedCents = Math.max(0, Math.min(walletBalanceCents, dueBeforeCredit))
  const summary = checkoutSummary({
    fullPriceCents: netServicesCents,
    depositCents,
    atBookingAddOnsCents: quote.addOnsNowCents,
    inStoreAddOnsCents: quote.addOnsInStoreCents,
    creditsAppliedCents: walletAppliedCents,
  })

  const lines: QuoteLine[] = [...quote.lines]
  if (discount && discountCents > 0) {
    lines.push({ label: discount.label, detail: null, cents: -discountCents, timing: "now" })
  }
  return { lines, discountCents, walletAppliedCents, ...summary }
}
