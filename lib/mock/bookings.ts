import {
  bandForWeight,
  bookingTotalCents,
  depositForBooking,
  splitAcrossDogs,
  transportLegsFor,
} from "@/lib/booking-math"
import { isClass } from "@/lib/booking/draft"
import { ADD_ONS, CATEGORIES } from "@/lib/mock/catalogue"
import type { CommerceData } from "@/lib/mock/commerce"
import { addDays, addMinutes, MOCK_TODAY, sydneyDateTime, weekday } from "@/lib/mock/dates"
import { TRANSPORT_ZONES, type PeopleData } from "@/lib/mock/people"
import { MEMBERSHIP_PLANS, PACKAGE_PRODUCTS } from "@/lib/mock/products"
import type { Random } from "@/lib/mock/random"
import { STAFF_USERS } from "@/lib/mock/staff"
import type {
  Booking,
  BookingAddOn,
  BookingGroup,
  BookingSource,
  BookingStatus,
  Client,
  Dog,
  IsoDate,
  Payment,
  ServiceCategory,
  ServiceVariant,
} from "@/lib/types"

export type BookingData = {
  bookings: Booking[]
  bookingGroups: BookingGroup[]
  payments: Payment[]
}

const CATEGORY_WEIGHTS: (readonly [string, number])[] = [
  ["playcare", 34],
  ["full-groom", 12],
  ["tidy-up", 7],
  ["wash-long", 5],
  ["wash-short", 4],
  ["adventures", 11],
  ["boarding", 8],
  ["intro", 6],
  ["nails-ears-teeth", 6],
  ["pawties", 3],
  ["puppy-yoga", 4],
]

const GROOM_NOTES = [
  "Lovely on the table. Used 10 mm blade body, scissored legs.",
  "Some matting behind ears — de-matted, owner advised to brush daily.",
  "Nervous with the dryer; used low heat and took breaks.",
  "Coat in great condition. Kept teddy bear face as requested.",
]

const zoneSuburbs = new Set(TRANSPORT_ZONES.flatMap((zone) => zone.suburbs))

function categoryById(id: string) {
  const category = CATEGORIES.find((candidate) => candidate.id === id)
  if (!category) throw new Error(`Unknown category ${id}`)
  return category
}

function startHourFor(category: ServiceCategory, random: Random) {
  switch (category.serviceLine) {
    case "playcare":
    case "adventures":
    case "boarding":
      return { hour: random.pick([7, 8, 8, 9]), minute: random.pick([0, 30]) }
    case "intro":
      return { hour: random.pick([9, 10]), minute: 0 }
    case "grooming":
      return category.id === "nails-ears-teeth"
        ? { hour: random.int(9, 16), minute: random.pick([0, 15, 30, 45]) }
        : { hour: random.int(8, 14), minute: 0 }
    case "pawties":
      return { hour: 11, minute: 0 }
    case "puppy_yoga":
      return { hour: random.pick([10, 15]), minute: 0 }
  }
}

function statusFor(
  dayOffset: number,
  category: ServiceCategory,
  random: Random
): BookingStatus {
  if (dayOffset < 0) {
    return random.weighted<BookingStatus>([
      ["completed", 85],
      ["cancelled", 9],
      ["no_show", 6],
    ])
  }
  if (dayOffset === 0) {
    return random.weighted<BookingStatus>([
      ["confirmed", 30],
      ["checked_in", 35],
      ["ready_for_pickup", 15],
      ["completed", 15],
      ["cancelled", 5],
    ])
  }
  if (category.flow === "request") {
    return random.weighted<BookingStatus>([
      ["requested", 55],
      ["confirmed", 40],
      ["cancelled", 5],
    ])
  }
  return random.weighted<BookingStatus>([
    ["confirmed", 95],
    ["cancelled", 5],
  ])
}

function pickVariant(
  category: ServiceCategory,
  dog: Dog,
  dogCount: 1 | 2,
  canUseTransport: boolean,
  random: Random
): ServiceVariant {
  if (category.weightBands.length > 0) {
    const band = bandForWeight(category.weightBands, dog.weightKg)
    return category.variants.find((variant) => variant.weightBandId === band.id) ?? category.variants[0]
  }
  const options = category.variants.filter(
    (variant) => variant.dogCount === dogCount && (canUseTransport || !variant.includesTransport)
  )
  return random.pick(options.length > 0 ? options : category.variants)
}

function pickAddOns(category: ServiceCategory, random: Random, canUseTransport: boolean): BookingAddOn[] {
  if (category.addOnIds.length === 0 || !random.chance(0.45)) return []
  const pool = ADD_ONS.filter(
    (addOn) =>
      category.addOnIds.includes(addOn.id) &&
      (canUseTransport || addOn.group !== "transport")
  )
  return random.sample(pool, random.int(1, 2)).map((addOn) => ({
    addOnId: addOn.id,
    name: addOn.name,
    priceCents: addOn.priceCents,
    paymentTiming: addOn.paymentTiming,
  }))
}

function formAnswersFor(category: ServiceCategory, dog: Dog, random: Random): Record<string, string> {
  if (category.serviceLine === "grooming" && category.id !== "nails-ears-teeth") {
    return {
      "Haircut style": dog.haircutNotes || "Same as last time",
      "Was the last cut done here?": random.chance(0.7) ? "Yes" : "No",
      "Rupert Pet Rides": random.chance(0.1) ? "Arriving with Rupert Pet Rides" : "No",
    }
  }
  if (category.serviceLine === "boarding") {
    return {
      Feeding: random.pick(["Own food, twice daily", "Dry food morning, wet food evening"]),
      "Medications": dog.medications || "None",
      "Rupert Pet Rides": random.chance(0.15) ? "Departing with Rupert Pet Rides" : "No",
    }
  }
  if (category.serviceLine === "pawties") {
    return { "Guest dogs": String(random.int(3, 8)), Theme: random.pick(["Tropical", "Pink & gold", "Superheroes"]) }
  }
  return {}
}

export function generateBookings(
  random: Random,
  people: PeopleData,
  commerce: CommerceData
): BookingData {
  const bookings: Booking[] = []
  const bookingGroups: BookingGroup[] = []
  const payments: Payment[] = []
  const clientsById = new Map(people.clients.map((client) => [client.id, client]))
  const dogsByClient = new Map<string, Dog[]>()
  for (const dog of people.dogs) {
    dogsByClient.set(dog.clientId, [...(dogsByClient.get(dog.clientId) ?? []), dog])
  }
  const activePassByClient = new Map(
    commerce.packagePasses.filter((pass) => pass.status === "active").map((pass) => [pass.clientId, pass.id])
  )
  const activeMembershipByClient = new Map(
    commerce.memberships.filter((membership) => membership.status === "active").map((membership) => [membership.clientId, membership.id])
  )
  const frontDeskBySite = new Map(
    STAFF_USERS.filter((user) => user.isSharedShopLogin).map((user) => [user.siteIds[0], user.id])
  )

  let referenceCounter = 24000

  function addPayment(payment: Omit<Payment, "id">) {
    payments.push({ id: `pay-${String(payments.length + 1).padStart(4, "0")}`, ...payment })
  }

  function eligibleDogs(category: ServiceCategory, dayOffset: number) {
    return people.dogs.filter((dog) => {
      if (category.id === "intro") {
        return dayOffset < 0 ? dog.introStatus === "passed" : dog.introStatus === "booked"
      }
      if (category.requiresIntro && dog.introStatus !== "passed") return false
      if (category.minWeightKg !== null && dog.weightKg <= category.minWeightKg) return false
      return true
    })
  }

  function createGroup(date: IsoDate, dayOffset: number, category: ServiceCategory, forcedDog?: Dog) {
    const candidates = forcedDog ? [forcedDog] : eligibleDogs(category, dayOffset)
    if (candidates.length === 0) return
    const firstDog = forcedDog ?? random.pick(candidates)
    const client = clientsById.get(firstDog.clientId) as Client
    const siblingDogs = (dogsByClient.get(client.id) ?? []).filter(
      (dog) => dog.id !== firstDog.id && candidates.includes(dog)
    )
    const hasTwoDogVariant = category.variants.some((variant) => variant.dogCount === 2)
    const isMultiDog = forcedDog ? false : siblingDogs.length > 0 && random.chance(hasTwoDogVariant ? 0.3 : 0.15)
    const groupDogs = isMultiDog ? [firstDog, siblingDogs[0]] : [firstDog]
    const canUseTransport = zoneSuburbs.has(client.address.suburb)
    const siteId = category.id === "puppy-yoga" ? "marrickville" : client.homeSiteId
    const { hour, minute } = startHourFor(category, random)
    const startAt = sydneyDateTime(date, hour, minute)
    const status = statusFor(dayOffset, category, random)
    const source: BookingSource =
      dayOffset > 7
        ? "portal"
        : random.weighted<BookingSource>([
            ["portal", 80],
            ["acuity_walk_in", 12],
            ["acuity_phone", 8],
          ])
    const nights = category.serviceLine === "boarding" ? random.int(1, 4) : 0
    const sharedVariant = hasTwoDogVariant
      ? pickVariant(category, firstDog, isMultiDog ? 2 : 1, canUseTransport, random)
      : null
    const sharedPriceSplit = sharedVariant ? splitAcrossDogs(sharedVariant.priceCents, groupDogs.length) : null
    const redemptionId =
      (category.id === "playcare" || category.id === "adventures") && !isMultiDog && random.chance(0.6)
        ? activeMembershipByClient.get(client.id) ?? activePassByClient.get(client.id) ?? null
        : null
    const couponCode = category.id === "intro" && random.chance(0.3) ? "FREEINTRO" : null
    const groupId = `group-${String(bookingGroups.length + 1).padStart(4, "0")}`
    const createdAt = sydneyDateTime(addDays(date, -random.int(1, 14)), random.int(8, 21))
    const groupBookingIds: string[] = []

    const bookedDogs = isClass(category) ? [firstDog] : groupDogs
    bookedDogs.forEach((dog, dogIndex) => {
      const variant = sharedVariant ?? pickVariant(category, dog, 1, canUseTransport, random)
      const attendees = isClass(category) ? 1 + (bookings.length % 2) : 1
      const basePrice = sharedPriceSplit ? sharedPriceSplit[dogIndex] : variant.priceCents
      const priceCents = basePrice * Math.max(1, nights) * attendees
      const discountCents = couponCode === "FREEINTRO" || redemptionId ? priceCents : 0
      const addOns = pickAddOns(category, random, canUseTransport)
      const isGroomingRequest = category.serviceLine === "grooming" && category.flow === "request"
      const isFinished = status === "completed" || status === "ready_for_pickup"
      const extras =
        isGroomingRequest && isFinished && random.chance(0.3)
          ? [
              {
                id: `extra-${bookings.length + 1}`,
                label: random.chance(0.5) ? "De-matting" : dog.weightKg > 20 ? "Flea procedure (Large)" : "Flea procedure (XS–Standard)",
                priceCents: random.chance(0.5) ? 2000 : dog.weightKg > 20 ? 3000 : 2000,
                addedBy: dog.weightKg > 20 ? "staff-groomer-mia" : "staff-groomer-josh",
                addedAt: addMinutes(startAt, 60),
              },
            ]
          : []
      referenceCounter += 1
      const booking: Booking = {
        id: `booking-${String(bookings.length + 1).padStart(4, "0")}`,
        reference: `DIT-${referenceCounter}`,
        groupId,
        clientId: client.id,
        dogId: isClass(category) ? null : dog.id,
        attendees,
        siteId,
        categoryId: category.id,
        variantId: variant.id,
        status,
        source,
        startAt,
        endAt: addMinutes(startAt, nights > 0 ? nights * 1440 : variant.durationMinutes),
        nights,
        priceCents,
        discountCents,
        depositCents: depositForBooking(category, nights),
        addOns,
        extras,
        transportLegs: transportLegsFor(variant, addOns),
        passRedemptionId: redemptionId,
        couponCode,
        acuityAppointmentId: `mock-appt-${880000 + bookings.length}`,
        acuityCalendarId: `${siteId}-${category.id}`,
        formAnswers: formAnswersFor(category, dog, random),
        groomNotes:
          isGroomingRequest && status === "completed" ? random.pick(GROOM_NOTES) : "",
        haircutPhotoUrl: null,
        haircutPhotoName: null,
        extraChargeFlagged: false,
        createdAt,
      }
      bookings.push(booking)
      groupBookingIds.push(booking.id)
      recordPayments(booking, category, client, dayOffset)
    })

    bookingGroups.push({
      id: groupId,
      clientId: client.id,
      bookingIds: groupBookingIds,
      isRecurring: false,
      createdAt,
    })
  }

  function recordPayments(
    booking: Booking,
    category: ServiceCategory,
    client: Client,
    dayOffset: number
  ) {
    const atBookingAddOns = booking.addOns
      .filter((addOn) => addOn.paymentTiming === "at_booking")
      .reduce((sum, addOn) => sum + addOn.priceCents, 0)
    const total = bookingTotalCents(booking)
    const paidOnline = booking.source === "portal"

    if (paidOnline) {
      const upfront =
        category.paymentMode === "deposit"
          ? booking.depositCents + atBookingAddOns
          : booking.priceCents - booking.discountCents + atBookingAddOns
      if (upfront > 0) {
        addPayment({
          clientId: client.id,
          bookingId: booking.id,
          type: category.paymentMode === "deposit" ? "deposit" : "full",
          status: "succeeded",
          channel: "online",
          amountCents: upfront,
          stripePaymentIntentId: `pi_mock_${random.digits(16)}`,
          createdBy: client.id,
          createdAt: booking.createdAt,
          failureReason: null,
        })
      }
    }

    const alreadyPaid = paidOnline
      ? category.paymentMode === "deposit"
        ? booking.depositCents + atBookingAddOns
        : booking.priceCents - booking.discountCents + atBookingAddOns
      : 0
    const balance = total - alreadyPaid
    if (balance <= 0) return

    const frontDesk = frontDeskBySite.get(booking.siteId) ?? null
    if (booking.status === "completed") {
      const viaPos = random.chance(0.6)
      addPayment({
        clientId: client.id,
        bookingId: booking.id,
        type: "balance",
        status: "succeeded",
        channel: viaPos ? "lightspeed_pos" : "back_office",
        amountCents: balance,
        stripePaymentIntentId: viaPos ? null : `pi_mock_${random.digits(16)}`,
        createdBy: frontDesk,
        createdAt: booking.endAt,
        failureReason: null,
      })
      return
    }

    if (booking.status === "ready_for_pickup" && dayOffset === 0 && random.chance(0.35)) {
      addPayment({
        clientId: client.id,
        bookingId: booking.id,
        type: "balance",
        status: random.chance(0.5) ? "requires_action" : "failed",
        channel: "back_office",
        amountCents: balance,
        stripePaymentIntentId: `pi_mock_${random.digits(16)}`,
        createdBy: frontDesk,
        createdAt: addMinutes(booking.startAt, 240),
        failureReason: "Card declined by issuing bank",
      })
    }
  }

  for (let dayOffset = -45; dayOffset <= 21; dayOffset += 1) {
    const date = addDays(MOCK_TODAY, dayOffset)
    if (weekday(date) === 0) continue
    const count = dayOffset === 0 ? 16 : dayOffset > 0 && dayOffset <= 3 ? random.int(3, 5) : random.int(2, 4)
    for (let index = 0; index < count; index += 1) {
      const category = categoryById(random.weighted(CATEGORY_WEIGHTS))
      createGroup(date, dayOffset, category)
    }
  }

  addRecurringSeries()

  // Older weeks are added after the main loop so the original bookings keep the same random stream.
  for (let dayOffset = -91; dayOffset < -45; dayOffset += 1) {
    const date = addDays(MOCK_TODAY, dayOffset)
    if (weekday(date) === 0) continue
    const count = random.int(2, 4)
    for (let index = 0; index < count; index += 1) {
      const category = categoryById(random.weighted(CATEGORY_WEIGHTS))
      createGroup(date, dayOffset, category)
    }
  }

  const boarded = new Set(bookings.filter((booking) => booking.categoryId === "boarding" && booking.dogId).map((booking) => booking.dogId))
  const boardingDate = addDays(MOCK_TODAY, -88)
  for (const dog of people.dogs.filter((dog) => dog.introStatus === "passed" && !boarded.has(dog.id)).slice(0, 3)) {
    createGroup(boardingDate, -88, categoryById("boarding"), dog)
  }

  function addRecurringSeries() {
    const membershipClient = [...activeMembershipByClient.keys()][0]
    const dog = membershipClient ? dogsByClient.get(membershipClient)?.find((candidate) => candidate.introStatus === "passed") : undefined
    const client = membershipClient ? clientsById.get(membershipClient) : undefined
    if (!dog || !client) return
    const category = categoryById("playcare")
    const variant = category.variants[0]
    const groupId = `group-${String(bookingGroups.length + 1).padStart(4, "0")}`
    const ids: string[] = []
    for (let week = 0; week < 4; week += 1) {
      const base = addDays(MOCK_TODAY, 1 + week * 7)
      const date = weekday(base) === 0 ? addDays(base, 1) : base
      const startAt = sydneyDateTime(date, 8)
      referenceCounter += 1
      const membershipId = activeMembershipByClient.get(client.id) ?? null
      const booking: Booking = {
        id: `booking-${String(bookings.length + 1).padStart(4, "0")}`,
        reference: `DIT-${referenceCounter}`,
        groupId,
        clientId: client.id,
        dogId: dog.id,
        attendees: 1,
        siteId: client.homeSiteId,
        categoryId: category.id,
        variantId: variant.id,
        status: "confirmed",
        source: "portal",
        startAt,
        endAt: addMinutes(startAt, variant.durationMinutes),
        nights: 0,
        priceCents: variant.priceCents,
        discountCents: membershipId ? variant.priceCents : 0,
        depositCents: 0,
        addOns: [],
        extras: [],
        transportLegs: [],
        passRedemptionId: membershipId,
        couponCode: null,
        acuityAppointmentId: `mock-appt-${880000 + bookings.length}`,
        acuityCalendarId: `${client.homeSiteId}-${category.id}`,
        formAnswers: {},
        groomNotes: "",
        haircutPhotoUrl: null,
        haircutPhotoName: null,
        extraChargeFlagged: false,
        createdAt: sydneyDateTime(addDays(MOCK_TODAY, -2), 19),
      }
      bookings.push(booking)
      ids.push(booking.id)
    }
    bookingGroups.push({
      id: groupId,
      clientId: client.id,
      bookingIds: ids,
      isRecurring: true,
      createdAt: sydneyDateTime(addDays(MOCK_TODAY, -2), 19),
    })
  }

  addNonBookingPayments()

  function addNonBookingPayments() {
    for (const pass of commerce.packagePasses) {
      const product = PACKAGE_PRODUCTS.find((candidate) => candidate.id === pass.productId)
      addPayment({
        clientId: pass.clientId,
        bookingId: null,
        type: "package",
        status: "succeeded",
        channel: "online",
        amountCents: product?.priceCents ?? 0,
        stripePaymentIntentId: `pi_mock_${random.digits(16)}`,
        createdBy: pass.clientId,
        createdAt: pass.purchasedAt,
        failureReason: null,
      })
    }
    for (const membership of commerce.memberships) {
      const plan = MEMBERSHIP_PLANS.find((candidate) => candidate.id === membership.planId)
      const failed = membership.status === "payment_failed"
      addPayment({
        clientId: membership.clientId,
        bookingId: null,
        type: failed ? "membership_weekly" : "membership_setup",
        status: failed ? "failed" : "succeeded",
        channel: "online",
        amountCents: (failed ? plan?.weeklyPriceCents : plan?.setupFeeCents) ?? 0,
        stripePaymentIntentId: `pi_mock_${random.digits(16)}`,
        createdBy: null,
        createdAt: failed ? sydneyDateTime(addDays(MOCK_TODAY, -1), 6) : membership.joinedAt,
        failureReason: failed ? "Insufficient funds" : null,
      })
    }
  }

  return { bookings, bookingGroups, payments }
}
