import { formatMoney } from "@/lib/format"
import type { AddOnGroup, ServiceCategory, ServiceLine } from "@/lib/types"

export const SERVICE_LINE_LABELS: Record<ServiceLine, string> = {
  intro: "Intro Assessment",
  playcare: "Playcare",
  adventures: "Adventures",
  grooming: "Grooming",
  boarding: "Boarding",
  pawties: "Pawties",
  puppy_yoga: "Puppy Yoga",
}

type PaymentInfo = Pick<ServiceCategory, "paymentMode" | "depositCents" | "depositBasis">

export function paymentLabel(category: PaymentInfo) {
  if (category.paymentMode === "full" || category.depositCents === null) return "Pay in full online"
  const amount = formatMoney(category.depositCents, { whole: true })
  return category.depositBasis === "per_dog_per_night"
    ? `${amount} deposit per dog per night`
    : `${amount} deposit per dog`
}

export function flowLabel(category: Pick<ServiceCategory, "flow">) {
  return category.flow === "request" ? "Request: staff confirm" : "Instant booking"
}

/** Who can book, phrased for clients. Order matters: blockers first. */
export function eligibilityNotes(category: ServiceCategory) {
  const notes: string[] = []
  if (category.newClientsOnly) notes.push("For new clients on their first visit.")
  if (category.requiresIntro) notes.push("Your dog must complete the Intro Assessment first.")
  if (category.minWeightKg !== null) notes.push(`Dogs over ${category.minWeightKg} kg only.`)
  if (category.minNoticeDays > 0) {
    notes.push(
      `Book at least ${category.minNoticeDays} day${category.minNoticeDays === 1 ? "" : "s"} ahead.`
    )
  }
  return notes
}

export function fromPriceCents(category: Pick<ServiceCategory, "variants">) {
  return Math.min(...category.variants.map((variant) => variant.priceCents))
}

export function formatDuration(minutes: number) {
  if (minutes >= 1440) return "24 hours"
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`
}

/** Groups where a booking can take at most one add-on. */
export const SINGLE_CHOICE_ADD_ON_GROUPS: AddOnGroup[] = ["transport", "tips"]

export const ADD_ON_GROUP_LABELS: Record<AddOnGroup, string> = {
  grooming: "Grooming extras",
  transport: "Transport",
  daycare: "Daycare extras",
  extras: "Extras",
  tips: "Tips",
}
