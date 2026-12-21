import type {
  Booking,
  BookingAddOn,
  Cents,
  DepositBasis,
  Payment,
  ServiceCategory,
  ServiceVariant,
  TransportLeg,
  WeightBand,
} from "@/lib/types"

export function transportLegsFor(variant: ServiceVariant, addOns: Pick<BookingAddOn, "addOnId">[]): TransportLeg[] {
  if (variant.includesTransport) return ["pickup", "dropoff"]
  const legs = new Set<TransportLeg>()
  for (const addOn of addOns) {
    if (addOn.addOnId === "bus-return") {
      legs.add("pickup")
      legs.add("dropoff")
    }
    if (addOn.addOnId === "bus-pickup") legs.add("pickup")
    if (addOn.addOnId === "bus-dropoff") legs.add("dropoff")
  }
  return [...legs]
}

/** Heavier than the top band falls into the last (open-ended) band. */
export function bandForWeight(bands: WeightBand[], weightKg: number) {
  return (
    bands.find(
      (band) => weightKg >= band.minKg && (band.maxKg === null || weightKg <= band.maxKg)
    ) ?? bands[bands.length - 1]
  )
}

const SETTLED_PAYMENT_TYPES = new Set<Payment["type"]>([
  "deposit",
  "full",
  "balance",
  "extra",
])

export function bookingTotalCents(booking: Booking): Cents {
  const base = Math.max(0, booking.priceCents - booking.discountCents)
  const addOns = booking.addOns.reduce((sum, addOn) => sum + addOn.priceCents, 0)
  const extras = booking.extras.reduce((sum, extra) => sum + extra.priceCents, 0)
  return base + addOns + extras
}

export function bookingPaidCents(booking: Booking, payments: Payment[]): Cents {
  return payments
    .filter((payment) => payment.bookingId === booking.id)
    .reduce((sum, payment) => {
      if (payment.type === "refund" && payment.status === "succeeded") {
        return sum - payment.amountCents
      }
      if (SETTLED_PAYMENT_TYPES.has(payment.type) && payment.status === "succeeded") {
        return sum + payment.amountCents
      }
      return sum
    }, 0)
}

export function bookingOutstandingCents(booking: Booking, payments: Payment[]): Cents {
  if (booking.status === "cancelled") return 0
  return Math.max(0, bookingTotalCents(booking) - bookingPaidCents(booking, payments))
}

export function depositForBooking(
  category: Pick<ServiceCategory, "paymentMode" | "depositCents" | "depositBasis">,
  nights: number
): Cents {
  if (category.paymentMode !== "deposit" || category.depositCents === null) return 0
  return depositAmount(category.depositCents, category.depositBasis, nights)
}

export function depositAmount(
  depositCents: Cents,
  basis: DepositBasis | null,
  nights: number
): Cents {
  return basis === "per_dog_per_night" ? depositCents * Math.max(1, nights) : depositCents
}

/** Splits a multi-dog price across one appointment per dog without losing cents. */
export function splitAcrossDogs(totalCents: Cents, dogCount: number): Cents[] {
  const base = Math.floor(totalCents / dogCount)
  const remainder = totalCents - base * dogCount
  return Array.from({ length: dogCount }, (_, index) => base + (index < remainder ? 1 : 0))
}

export type CheckoutSummary = {
  fullPriceCents: Cents
  dueNowCents: Cents
  dueInStoreCents: Cents
}

export function checkoutSummary(input: {
  fullPriceCents: Cents
  depositCents: Cents | null
  atBookingAddOnsCents: Cents
  inStoreAddOnsCents: Cents
  creditsAppliedCents?: Cents
}): CheckoutSummary {
  const base = input.depositCents ?? input.fullPriceCents
  const dueBeforeCredits = base + input.atBookingAddOnsCents
  const dueNowCents = Math.max(0, dueBeforeCredits - (input.creditsAppliedCents ?? 0))
  const dueInStoreCents =
    input.depositCents === null
      ? input.inStoreAddOnsCents
      : input.fullPriceCents - input.depositCents + input.inStoreAddOnsCents
  return {
    fullPriceCents: input.fullPriceCents + input.atBookingAddOnsCents + input.inStoreAddOnsCents,
    dueNowCents,
    dueInStoreCents,
  }
}
