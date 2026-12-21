import { ApiError, parseInput, request } from "@/lib/api/client"
import { resolveDraft, type ResolvedDraft } from "@/lib/api/booking-context"
import {
  AUTHENTICATION_FAILED_MESSAGE,
  createChallengeStore,
  declineReason,
  mockIntentId,
  needsAuthentication,
  nextPaymentId,
  resolveCard,
  saveCard,
  type CardChoice,
  type ChargeCard,
} from "@/lib/api/card-payments"
import { priceChoice, type CheckoutChoice, type PricedChoice } from "@/lib/api/checkout"
import { assertClientAccess, requireSession } from "@/lib/api/guards"
import { depositForBooking, splitAcrossDogs, transportLegsFor } from "@/lib/booking-math"
import { consentsFor } from "@/lib/booking/consents"
import type { BookingDraft } from "@/lib/booking/draft"
import { answersForDog, formAnswersSchema, formSectionsFor } from "@/lib/booking/forms"
import { memberDiscountPercent, surchargeCents } from "@/lib/booking/price-adjustments"
import { variantsForDogs } from "@/lib/booking/quote"
import { addMinutes } from "@/lib/dates"
import { getDb, type MockDb } from "@/lib/mock/db"
import type { Booking, BookingStatus, Dog, Id, Payment, PurchaseFlow, Session } from "@/lib/types"

export type { CardChoice } from "@/lib/api/card-payments"

export type PaymentInput = CheckoutChoice & { card: CardChoice | null }

export type CreateBookingResult =
  | { outcome: "completed"; groupId: Id }
  | { outcome: "requires_action"; challengeId: string }

type PendingChallenge = { clientId: Id; draft: BookingDraft; choice: CheckoutChoice; card: ChargeCard }

const pendingChallenges = createChallengeStore<PendingChallenge>("seti")

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

function checkDetailsAndConsents(resolved: ResolvedDraft, draft: BookingDraft) {
  const missing = consentsFor(resolved.category).find((consent) => consent.required && !draft.consents[consent.id])
  if (missing) fail("CONSENT_REQUIRED", "Accept the booking terms before paying.")
  const sections = formSectionsFor(resolved.category, resolved.dogs, {})
  const answers = Object.fromEntries(
    sections.flatMap((section) => section.fields).map((field) => [field.key, draft.formAnswers[field.key] ?? ""])
  )
  parseInput(formAnswersSchema(sections), answers)
}

function recordFailedPayment(db: MockDb, session: Session, clientId: Id, priced: PricedChoice, flow: PurchaseFlow, reason: string) {
  db.payments.push({
    id: nextPaymentId(db),
    clientId,
    bookingId: null,
    type: flow === "request" ? "deposit" : "full",
    status: "failed",
    channel: "online",
    amountCents: priced.totals.dueNowCents,
    stripePaymentIntentId: mockIntentId(),
    createdBy: session.userId,
    createdAt: new Date().toISOString(),
    failureReason: reason,
  })
}

function nextReferenceNumber(db: MockDb) {
  return Math.max(24000, ...db.bookings.map((booking) => Number(booking.reference.replace("DIT-", "")) || 0)) + 1
}

/** One booking per dog per date, as Acuity holds one appointment per dog; classes hold one per date. */
function writeBookings(db: MockDb, session: Session, resolved: ResolvedDraft, priced: PricedChoice, draft: BookingDraft) {
  const { category, variant, dogs, attendees, site, client, slots, nights, addOns } = resolved
  const sections = formSectionsFor(category, dogs, {})
  const status: BookingStatus = category.flow === "request" ? "requested" : "confirmed"
  const percentOff = priced.discount?.percentOff ?? 0
  const redemptionId = priced.pass?.id ?? priced.membership?.id ?? null
  const now = new Date().toISOString()
  const groupId = `group-${String(db.bookingGroups.length + 1).padStart(4, "0")}`
  let reference = nextReferenceNumber(db)
  let walletLeft = priced.totals.walletAppliedCents
  const bookingIds: Id[] = []

  const perDog = variantsForDogs(category, variant, dogs)
  const shared = perDog.length === 1 && dogs.length > 1 ? perDog[0].variant : null
  const sharedSplit = shared ? splitAcrossDogs(shared.priceCents, dogs.length) : null

  const bookedDogs: (Dog | null)[] = attendees > 0 ? [null] : dogs

  slots.forEach((slot) => {
    bookedDogs.forEach((dog, dogIndex) => {
      const dogVariant =
        shared ?? perDog.find((entry) => dog !== null && entry.dog?.id === dog.id)?.variant ?? perDog[0].variant
      const unitCents = sharedSplit ? sharedSplit[dogIndex] : dogVariant.priceCents
      const priceCents = unitCents * Math.max(1, nights) * Math.max(1, attendees)
      const memberOff = priced.pass || priced.membership ? 0 : memberDiscountPercent(db, client.id, category)
      const memberCents = Math.round((priceCents * memberOff) / 100)
      const couponCents = Math.round(((priceCents - memberCents) * percentOff) / 100)
      const discountCents = memberCents + couponCents
      const netCents = priceCents - discountCents
      const weekendCents = surchargeCents(priceCents, slot.date, nights, db.rules)
      const depositCents = Math.min(depositForBooking(category, nights), netCents)
      const bookingAddOns = addOns
        .filter((addOn) => addOn.group !== "transport" || dogIndex === 0)
        .map((addOn) => ({ addOnId: addOn.id, name: addOn.name, priceCents: addOn.priceCents, paymentTiming: addOn.paymentTiming }))
      const booking: Booking = {
        id: `booking-${String(db.bookings.length + 1).padStart(4, "0")}`,
        reference: `DIT-${reference}`,
        groupId,
        clientId: client.id,
        dogId: dog?.id ?? null,
        attendees: Math.max(1, attendees),
        siteId: site.id,
        categoryId: category.id,
        variantId: dogVariant.id,
        status,
        source: "portal",
        startAt: slot.startAt,
        endAt: addMinutes(slot.startAt, nights > 0 ? nights * 1440 : dogVariant.durationMinutes),
        nights,
        priceCents: priceCents + weekendCents,
        discountCents,
        depositCents,
        addOns: bookingAddOns,
        extras: [],
        transportLegs: transportLegsFor(dogVariant, bookingAddOns),
        passRedemptionId: redemptionId,
        couponCode: priced.coupon?.code ?? null,
        acuityAppointmentId: `mock-appt-${880000 + db.bookings.length}`,
        acuityCalendarId: site.acuityCalendarId || `${site.id}-${category.id}`,
        formAnswers: answersForDog(sections, draft.formAnswers, dog?.id ?? null),
        groomNotes: "",
        haircutPhotoUrl: null,
        haircutPhotoName: null,
        extraChargeFlagged: false,
        createdAt: now,
      }
      reference += 1
      db.bookings.push(booking)
      bookingIds.push(booking.id)

      const atBooking = bookingAddOns
        .filter((addOn) => addOn.paymentTiming === "at_booking")
        .reduce((sum, addOn) => sum + addOn.priceCents, 0)
      const upfront = (category.paymentMode === "deposit" ? depositCents : netCents) + atBooking + weekendCents
      const fromWallet = Math.min(walletLeft, upfront)
      walletLeft -= fromWallet
      const payment = (amountCents: number, channel: Payment["channel"]): Payment => ({
        id: nextPaymentId(db),
        clientId: client.id,
        bookingId: booking.id,
        type: category.paymentMode === "deposit" ? "deposit" : "full",
        status: "succeeded",
        channel,
        amountCents,
        stripePaymentIntentId: channel === "online" ? mockIntentId() : null,
        createdBy: session.userId,
        createdAt: now,
        failureReason: null,
      })
      if (fromWallet > 0) {
        db.payments.push(payment(fromWallet, "wallet"))
        db.walletEntries.push({
          id: `wallet-live-${Date.now()}-${db.walletEntries.length}`,
          clientId: client.id,
          type: "redeemed",
          amountCents: -fromWallet,
          reason: `Applied to ${booking.reference}`,
          bookingId: booking.id,
          createdBy: session.userId,
          createdAt: now,
        })
      }
      if (upfront - fromWallet > 0) db.payments.push(payment(upfront - fromWallet, "online"))
    })
  })

  db.bookingGroups.push({
    id: groupId,
    clientId: client.id,
    bookingIds,
    isRecurring: draft.recurringWeeks !== null,
    createdAt: now,
  })
  return groupId
}

function applyRedemption(priced: PricedChoice, visits: number) {
  if (priced.pass) {
    priced.pass.visitsUsed += visits
    if (priced.pass.visitsUsed >= priced.pass.visitsTotal) priced.pass.status = "used_up"
  }
  if (priced.membership) priced.membership.visitsUsedThisWeek += visits
}

function complete(db: MockDb, session: Session, draft: BookingDraft, choice: CheckoutChoice, card: ChargeCard | null) {
  const resolved = resolveDraft(db, draft)
  checkDetailsAndConsents(resolved, draft)
  const priced = priceChoice(db, resolved, choice)
  const groupId = writeBookings(db, session, resolved, priced, draft)
  applyRedemption(priced, resolved.slots.length)
  if (card) saveCard(db, resolved.client.id, card)
  if (resolved.category.newClientsOnly) {
    resolved.dogs.forEach((dog) => {
      if (dog.introStatus === "not_booked") dog.introStatus = "booked"
    })
  }
  return groupId
}

export function createBooking(draft: BookingDraft, input: PaymentInput) {
  return request((): CreateBookingResult => {
    const session = requireSession()
    const db = getDb()
    const resolved = resolveDraft(db, draft)
    checkDetailsAndConsents(resolved, draft)
    const choice: CheckoutChoice = { redemption: input.redemption, couponCode: input.couponCode, useWallet: input.useWallet }
    const priced = priceChoice(db, resolved, choice)

    const needsCard = priced.totals.dueNowCents > 0 || resolved.category.paymentMode === "deposit"
    if (needsCard && !input.card) fail("CARD_REQUIRED", "Add a card to finish your booking.")
    const card = input.card ? resolveCard(db, resolved.client.id, input.card) : null

    if (card) {
      const decline = declineReason(card)
      if (decline) {
        recordFailedPayment(db, session, resolved.client.id, priced, resolved.category.flow, decline)
        fail("PAYMENT_DECLINED", decline)
      }
      if (needsAuthentication(card)) {
        const challengeId = pendingChallenges.hold({ clientId: resolved.client.id, draft, choice, card })
        return { outcome: "requires_action", challengeId }
      }
    }
    return { outcome: "completed", groupId: complete(db, session, draft, choice, card) }
  })
}

export function completeAuthentication(challengeId: string, approved: boolean) {
  return request((): CreateBookingResult => {
    const session = requireSession()
    const db = getDb()
    const pending = pendingChallenges.take(challengeId, (payload) => assertClientAccess(session, payload.clientId))
    if (!approved) {
      const resolved = resolveDraft(db, pending.draft)
      const priced = priceChoice(db, resolved, pending.choice)
      recordFailedPayment(db, session, pending.clientId, priced, resolved.category.flow, AUTHENTICATION_FAILED_MESSAGE)
      fail("AUTHENTICATION_FAILED", AUTHENTICATION_FAILED_MESSAGE)
    }
    return { outcome: "completed", groupId: complete(db, session, pending.draft, pending.choice, pending.card) }
  })
}