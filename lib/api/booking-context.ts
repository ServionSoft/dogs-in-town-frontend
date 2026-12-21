import { ApiError } from "@/lib/api/client"
import { bookingSitesFor, computeAvailability, currentClient, findService, transportZoneFor } from "@/lib/api/booking"
import {
  isBoarding,
  isClass,
  MAX_CLASS_ATTENDEES,
  partySize,
  type BookingDraft,
  type DraftSlot,
} from "@/lib/booking/draft"
import { dogEligibility } from "@/lib/booking/eligibility"
import { memberDiscountPercent } from "@/lib/booking/price-adjustments"
import { quoteBooking, sizeMismatch, type BookingQuote } from "@/lib/booking/quote"
import { MAX_BOARDING_NIGHTS, MAX_DATES_PER_BOOKING, MAX_RECURRING_WEEKS } from "@/lib/booking/schedule"
import { SINGLE_CHOICE_ADD_ON_GROUPS } from "@/lib/catalogue-display"
import { formatDateTime, todaySydney } from "@/lib/format"
import type { MockDb } from "@/lib/mock/db"
import type { AddOn, Client, Dog, ServiceCategory, ServiceVariant, Site } from "@/lib/types"

const MAX_DOGS_PER_BOOKING = 2

/** Everything chosen before Details: enough to show times and extras. */
export type DraftChoice = {
  client: Client
  category: ServiceCategory
  variant: ServiceVariant
  /** People booked on a class; 0 for dog services. */
  attendees: number
  site: Site
}

export type DraftSelection = DraftChoice & { dogs: Dog[] }

export type ResolvedDraft = DraftSelection & {
  slots: DraftSlot[]
  nights: number
  addOns: AddOn[]
  quote: BookingQuote
}

export type AddOnOption = AddOn & { unavailableReason: string | null }

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

/** Steps 1–3: service, option and location, re-checked against current data. */
export function resolveChoice(db: MockDb, draft: BookingDraft): DraftChoice {
  const client = currentClient(db)
  const { category, variant } = findService(db, draft.categoryId, draft.variantId)
  if (!variant) fail("VALIDATION_ERROR", "Choose an option for this service.")
  if (isClass(category) && (draft.attendees < 1 || draft.attendees > MAX_CLASS_ATTENDEES)) {
    fail("VALIDATION_ERROR", `Choose 1 to ${MAX_CLASS_ATTENDEES} people for this class.`)
  }
  const site = bookingSitesFor(db, category, variant, client).find((candidate) => candidate.id === draft.siteId)
  if (!site) fail("SITE_UNAVAILABLE", "This location can't take this booking. Choose another location.")
  return { client, category, variant, attendees: isClass(category) ? draft.attendees : 0, site }
}

/** Adds the dogs chosen on Details: owned, eligible, the option's count, and the chosen size. */
export function resolveSelection(db: MockDb, draft: BookingDraft): DraftSelection {
  const choice = resolveChoice(db, draft)
  const { client, category, variant } = choice
  if (isClass(category)) {
    if (draft.dogIds.length > 0) fail("VALIDATION_ERROR", "Classes are booked for people, not dogs.")
    return { ...choice, dogs: [] }
  }

  const dogs = draft.dogIds.map((dogId) => {
    const dog = db.dogs.find((candidate) => candidate.id === dogId && candidate.clientId === client.id)
    return dog ?? fail("DOG_NOT_FOUND", "One of the chosen dogs is no longer on your account.")
  })
  if (dogs.length !== variant.dogCount || dogs.length > MAX_DOGS_PER_BOOKING) {
    fail("VALIDATION_ERROR", "Choose the right number of dogs for this option.")
  }
  const today = todaySydney()
  dogs.forEach((dog) => {
    const eligibility = dogEligibility(category, dog, today)
    if (eligibility.status === "blocked") fail("DOG_NOT_ELIGIBLE", eligibility.reasons[0])
    const fits = sizeMismatch(category, variant, dog)
    if (fits) fail("SIZE_MISMATCH", `${dog.name} is ${dog.weightKg} kg. Choose the ${fits.label} option instead.`)
  })
  return { ...choice, dogs }
}

function resolveSchedule(db: MockDb, selection: DraftSelection, draft: BookingDraft) {
  const { category, variant, attendees, site } = selection
  const boarding = isBoarding(category)
  const maxSlots = boarding ? 1 : Math.max(MAX_DATES_PER_BOOKING, MAX_RECURRING_WEEKS)
  if (draft.slots.length === 0 || draft.slots.length > maxSlots) fail("VALIDATION_ERROR", "Choose your dates again.")
  if (new Set(draft.slots.map((slot) => slot.date)).size !== draft.slots.length) {
    fail("VALIDATION_ERROR", "Each date can only be booked once.")
  }
  if (boarding && (draft.nights < 1 || draft.nights > MAX_BOARDING_NIGHTS)) {
    fail("VALIDATION_ERROR", `Boarding is 1 to ${MAX_BOARDING_NIGHTS} nights.`)
  }

  const days = computeAvailability(db, {
    categoryId: category.id,
    variantId: variant.id,
    siteId: site.id,
    dogCount: partySize({ attendees }, variant),
    dates: draft.slots.map((slot) => slot.date),
  })
  draft.slots.forEach((slot) => {
    const day = days.find((candidate) => candidate.date === slot.date)
    const match = day?.slots.find((candidate) => candidate.startAt === slot.startAt)
    if (!match?.available) fail("SLOT_UNAVAILABLE", `${formatDateTime(slot.startAt)} is no longer available.`)
  })
  return { slots: draft.slots, nights: boarding ? draft.nights : 0 }
}

export function addOnOptions(db: MockDb, selection: DraftChoice): AddOnOption[] {
  const { category, variant, site, client } = selection
  return db.addOns
    .filter((addOn) => category.addOnIds.includes(addOn.id))
    .map((addOn) => {
      let unavailableReason: string | null = null
      if (addOn.group === "transport") {
        if (variant?.includesTransport) unavailableReason = "Transport is already included in your option."
        else if (!transportZoneFor(db, site.id, client)) {
          unavailableReason = `The Doggy Bus from ${site.name} doesn't reach ${client.address.suburb}.`
        }
      }
      return { ...addOn, unavailableReason }
    })
}

function resolveAddOns(db: MockDb, selection: DraftChoice, draft: BookingDraft) {
  const options = addOnOptions(db, selection)
  const addOns = draft.addOnIds.map((addOnId) => {
    const option = options.find((candidate) => candidate.id === addOnId)
    if (!option || option.unavailableReason) {
      fail("ADD_ON_UNAVAILABLE", option?.unavailableReason ?? "One of the chosen add-ons isn't available.")
    }
    return option
  })
  SINGLE_CHOICE_ADD_ON_GROUPS.forEach((group) => {
    if (addOns.filter((addOn) => addOn.group === group).length > 1) {
      fail("VALIDATION_ERROR", "Choose only one transport option and one tip.")
    }
  })
  return addOns
}

export function resolveDraft(db: MockDb, draft: BookingDraft): ResolvedDraft {
  const selection = resolveSelection(db, draft)
  const { slots, nights } = resolveSchedule(db, selection, draft)
  const addOns = resolveAddOns(db, selection, draft)
  const quote = quoteBooking({
    category: selection.category,
    variant: selection.variant,
    dogs: selection.dogs,
    attendees: selection.attendees,
    dateCount: slots.length,
    nights,
    addOns,
    memberDiscountPercent: memberDiscountPercent(db, selection.client.id, selection.category),
    stays: slots.map((slot) => ({ date: slot.date, nights })),
    longWeekendDates: db.rules.longWeekendDates,
    longWeekendSurchargePercent: db.rules.longWeekendSurchargePercent,
  })
  return { ...selection, slots, nights, addOns, quote }
}
