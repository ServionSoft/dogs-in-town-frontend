import type { Id, IsoDate, IsoDateTime, ServiceCategory } from "@/lib/types"

export type DraftSlot = { date: IsoDate; time: string; startAt: IsoDateTime }

/** Mirrors the current portal: Services → Appointment → Location → Booking → Details → Payment. */
export type StepKey = "service" | "appointment" | "site" | "time" | "details" | "payment"

export type BookingDraft = {
  version: 2
  categoryId: Id | null
  /** For size-banded services this is the chosen size, booked for one dog. */
  variantId: Id | null
  dogIds: Id[]
  /** Classes (Puppy Yoga) are booked for people instead of dogs. */
  attendees: number
  siteId: Id | null
  slots: DraftSlot[]
  /** Boarding only. */
  nights: number
  recurringWeeks: number | null
  addOnIds: Id[]
  formAnswers: Record<string, string>
  consents: Record<string, boolean>
  /** Details (dogs, forms, terms) count as done once the client continues past them. */
  visited: StepKey[]
}

export const BOOKING_STEPS: { key: StepKey; label: string; path: string }[] = [
  { key: "service", label: "Services", path: "/book" },
  { key: "appointment", label: "Appointment", path: "/book/appointment" },
  { key: "site", label: "Location", path: "/book/site" },
  { key: "time", label: "Booking", path: "/book/time" },
  { key: "details", label: "Details", path: "/book/details" },
  { key: "payment", label: "Payment", path: "/book/payment" },
]

export const INTRO_BOOKING_PATH = "/book?category=intro-assessment"

export const EMPTY_DRAFT: BookingDraft = {
  version: 2,
  categoryId: null,
  variantId: null,
  dogIds: [],
  attendees: 0,
  siteId: null,
  slots: [],
  nights: 0,
  recurringWeeks: null,
  addOnIds: [],
  formAnswers: {},
  consents: {},
  visited: [],
}

export function isBanded(category: Pick<ServiceCategory, "weightBands">) {
  return category.weightBands.length > 0
}

export function isBoarding(category: Pick<ServiceCategory, "serviceLine">) {
  return category.serviceLine === "boarding"
}

export const MAX_CLASS_ATTENDEES = 4

export function isClass(category: Pick<ServiceCategory, "serviceLine">) {
  return category.serviceLine === "puppy_yoga"
}

/** Checks presence only; eligibility and availability are re-checked by the services. */
function isStepComplete(step: StepKey, draft: BookingDraft) {
  switch (step) {
    case "service":
      return draft.categoryId !== null
    case "appointment":
      return draft.variantId !== null
    case "site":
      return draft.siteId !== null
    case "time":
      return draft.slots.length > 0
    case "details":
      return draft.visited.includes(step)
    case "payment":
      return false
  }
}

/** Dogs are chosen after the time, so availability is checked for the option's dog count. */
export function partySize(draft: Pick<BookingDraft, "attendees">, variant: { dogCount: number } | null) {
  return draft.attendees > 0 ? draft.attendees : (variant?.dogCount ?? 1)
}

export function firstIncompleteStep(draft: BookingDraft) {
  return BOOKING_STEPS.find((step) => !isStepComplete(step.key, draft)) ?? BOOKING_STEPS[BOOKING_STEPS.length - 1]
}

/** Cache key for data that depends on the booking choices (prices, add-ons, checkout). */
export function draftKey(draft: BookingDraft) {
  return JSON.stringify([
    draft.categoryId,
    draft.variantId,
    draft.dogIds,
    draft.attendees,
    draft.siteId,
    draft.slots.map((slot) => slot.startAt),
    draft.nights,
    draft.addOnIds,
  ])
}

export function stepIndex(step: StepKey) {
  return BOOKING_STEPS.findIndex((candidate) => candidate.key === step)
}

/** Changing an earlier choice clears every later one that depended on it. */
export function withService(draft: BookingDraft, categoryId: Id): BookingDraft {
  if (draft.categoryId === categoryId) return draft
  return { ...EMPTY_DRAFT, categoryId }
}

/** The option sets the dog count, so dogs, dates and extras are chosen again. */
export function withAppointment(draft: BookingDraft, variantId: Id, attendees: number): BookingDraft {
  if (draft.variantId === variantId && draft.attendees === attendees) return draft
  return {
    ...EMPTY_DRAFT,
    categoryId: draft.categoryId,
    variantId,
    attendees,
    siteId: draft.siteId,
  }
}

export function withSite(draft: BookingDraft, siteId: Id): BookingDraft {
  if (draft.siteId === siteId) return draft
  return { ...draft, siteId, slots: [], recurringWeeks: null, addOnIds: [] }
}

export function withBooking(
  draft: BookingDraft,
  booking: { slots: DraftSlot[]; nights: number; recurringWeeks: number | null; addOnIds: Id[] }
): BookingDraft {
  return { ...draft, ...booking }
}

export function withDetails(
  draft: BookingDraft,
  details: { dogIds: Id[]; formAnswers: Record<string, string>; consents: Record<string, boolean> }
): BookingDraft {
  const visited = draft.visited.includes("details") ? draft.visited : [...draft.visited, "details" as const]
  return { ...draft, ...details, visited }
}
