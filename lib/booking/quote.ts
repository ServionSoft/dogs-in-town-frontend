import { bandForWeight, checkoutSummary, depositAmount } from "@/lib/booking-math"
import { isBanded, isBoarding, isClass } from "@/lib/booking/draft"
import { surchargeCents } from "@/lib/booking/price-adjustments"
import { formatMoney } from "@/lib/format"
import type { AddOn, Cents, Dog, IsoDate, ServiceCategory, ServiceVariant } from "@/lib/types"

export type QuoteLine = {
  label: string
  detail: string | null
  cents: Cents
  timing: "now" | "in_store"
}

export type BookingQuote = {
  lines: QuoteLine[]
  servicesCents: Cents
  addOnsNowCents: Cents
  addOnsInStoreCents: Cents
  fullPriceCents: Cents
  depositCents: Cents | null
  dueNowCents: Cents
  dueInStoreCents: Cents
  dogCount: number
  dateCount: number
  nights: number
  /** True until dogs and dates are chosen; amounts are then per visit for one dog. */
  isEstimate: boolean
}

type QuoteInput = {
  category: ServiceCategory
  variant: ServiceVariant | null
  dogs: Dog[]
  /** Classes only; ignored for dog services. */
  attendees?: number
  dateCount: number
  nights: number
  addOns: AddOn[]
  /** Active member percent for grooming. Coupons are applied later, on this net price. */
  memberDiscountPercent?: number
  stays?: { date: IsoDate; nights: number }[]
  longWeekendDates?: IsoDate[]
  longWeekendSurchargePercent?: number
}

function multiplierDetail(unitCents: Cents, parts: string[]) {
  const visible = parts.filter(Boolean)
  return visible.length === 0 ? null : [formatMoney(unitCents), ...visible].join(" × ")
}

/** Size-banded options are booked per dog, so the line names the dog once one is chosen. */
export function variantsForDogs(category: ServiceCategory, variant: ServiceVariant | null, dogs: Dog[]) {
  if (!variant) return []
  if (isBanded(category) && dogs.length > 0) return dogs.map((dog) => ({ dog, variant }))
  return [{ dog: null, variant }]
}

/** Null when the dog fits the chosen size; otherwise the size it does fit. */
export function sizeMismatch(category: ServiceCategory, variant: ServiceVariant | null, dog: Dog) {
  if (!isBanded(category) || !variant?.weightBandId) return null
  const band = bandForWeight(category.weightBands, dog.weightKg)
  return band.id === variant.weightBandId ? null : band
}

export function quoteBooking(input: QuoteInput): BookingQuote {
  const { category, variant, dogs } = input
  const nights = isBoarding(category) ? Math.max(1, input.nights) : 0
  const units = Math.max(1, nights)
  const dateCount = Math.max(1, input.dateCount)
  const attendees = isClass(category) ? Math.max(1, input.attendees ?? 0) : 1
  const dogCount = isClass(category)
    ? attendees
    : isBanded(category)
      ? Math.max(1, dogs.length)
      : (variant?.dogCount ?? 1)
  const nightsPart = nights > 0 ? `${nights} night${nights === 1 ? "" : "s"}` : ""
  const datesPart = dateCount > 1 ? `${dateCount} dates` : ""
  const attendeesPart = attendees > 1 ? `${attendees} people` : ""

  const serviceLines: QuoteLine[] = variantsForDogs(category, variant, dogs).map(({ dog, variant: chosen }) => ({
    label: dog ? `${dog.name}: ${category.name} (${chosen.name})` : chosen.name,
    detail: multiplierDetail(chosen.priceCents, [attendeesPart, nightsPart, datesPart]),
    cents: chosen.priceCents * attendees * units * dateCount,
    timing: "now",
  }))

  const addOnLines: QuoteLine[] = input.addOns.map((addOn) => {
    const quantity = addOn.group === "transport" ? dateCount : dogCount * dateCount
    return {
      label: addOn.isFromPrice ? `${addOn.name} (from)` : addOn.name,
      detail: quantity > 1 ? `${formatMoney(addOn.priceCents)} × ${quantity}` : null,
      cents: addOn.priceCents * quantity,
      timing: addOn.paymentTiming === "at_booking" ? "now" : "in_store",
    }
  })

  const grossServicesCents = serviceLines.reduce((sum, line) => sum + line.cents, 0)
  const memberPercent = input.memberDiscountPercent ?? 0
  const memberCents = memberPercent > 0 ? Math.round((grossServicesCents * memberPercent) / 100) : 0
  const servicesCents = grossServicesCents - memberCents
  const weekendRules = {
    longWeekendDates: input.longWeekendDates ?? [],
    longWeekendSurchargePercent: input.longWeekendSurchargePercent ?? 0,
  }
  const stays = input.stays ?? []
  const surcharge =
    stays.length === 0
      ? 0
      : stays.reduce(
          (sum, stay) => sum + surchargeCents(grossServicesCents / stays.length, stay.date, stay.nights, weekendRules),
          0
        )
  if (memberCents > 0) {
    serviceLines.push({
      label: `Member discount (${memberPercent}%)`,
      detail: null,
      cents: -memberCents,
      timing: "now",
    })
  }
  if (surcharge > 0) {
    addOnLines.push({
      label: `Long-weekend surcharge (${weekendRules.longWeekendSurchargePercent}%)`,
      detail: null,
      cents: surcharge,
      timing: "now",
    })
  }
  const sumBy = (timing: QuoteLine["timing"]) =>
    addOnLines.filter((line) => line.timing === timing).reduce((sum, line) => sum + line.cents, 0)
  const configuredDeposit =
    category.paymentMode === "deposit" && category.depositCents !== null
      ? depositAmount(category.depositCents, category.depositBasis, nights) * dogCount * dateCount
      : null
  const depositCents = configuredDeposit === null ? null : Math.min(configuredDeposit, servicesCents)
  const addOnsNowCents = sumBy("now")
  const addOnsInStoreCents = sumBy("in_store")
  const summary = checkoutSummary({
    fullPriceCents: servicesCents,
    depositCents,
    atBookingAddOnsCents: addOnsNowCents,
    inStoreAddOnsCents: addOnsInStoreCents,
  })

  return {
    lines: [...serviceLines, ...addOnLines],
    servicesCents,
    addOnsNowCents,
    addOnsInStoreCents,
    ...summary,
    depositCents,
    dogCount,
    dateCount,
    nights,
    isEstimate: serviceLines.length === 0 || input.dateCount === 0,
  }
}
