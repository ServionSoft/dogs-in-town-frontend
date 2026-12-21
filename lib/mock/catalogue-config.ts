import { addDays } from "@/lib/dates"
import { todaySydney } from "@/lib/format"
import type { CatalogueRules, IsoDate, TermsVersion } from "@/lib/types"

/** Mondays inside the 12-week report window. Report totals rise on these dates. */
function seededLongWeekends(today: IsoDate = todaySydney()) {
  const mondays: IsoDate[] = []
  for (let offset = -77; offset <= 0; offset += 1) {
    const date = addDays(today, offset)
    if (new Date(`${date}T12:00:00Z`).getUTCDay() === 1) mondays.push(date)
  }
  return mondays.slice(-3)
}

export const CURRENT_TERMS_VERSION = "tc-2026-11"

export const TERMS_VERSIONS: TermsVersion[] = [
  {
    version: CURRENT_TERMS_VERSION,
    publishedAt: "2026-11-01T00:00:00.000Z",
    paragraphs: [
      "Acceptance: I have read and agree to the Terms and Conditions of The Dog's Group PTY Ltd, including the inherent risks of dog care, grooming, playcare, training, transport and other services.",
      "Owner responsibility: I am the legal owner or authorised guardian and accept full responsibility for my dog's health, safety and behaviour during care.",
      "Card authorisation: I authorise The Dog's Group PTY Ltd to securely store and charge my card for services in accordance with the Terms.",
      "Emergency medical care: I authorise veterinary care in an emergency and accept all associated costs. We will make every effort to contact you promptly.",
      "Behaviour: my dog has no history of aggression unless I have disclosed it. Service may be refused if safety is a concern.",
      "Cancellation and no-shows: I acknowledge the cancellation and no-show policy and any applicable charges outlined in the Terms.",
      "Photos and videos: my dog's images may be used for marketing unless I opt out in writing.",
      "Surcharges: a 1.5% surcharge applies to Shopify credit card payments. In-store EFTPOS surcharges vary by card type and are calculated automatically, in line with the Competition and Consumer Act 2010 and Reserve Bank guidelines.",
      "Long weekends: packages and memberships are valid on long weekends, but a 25% surcharge applies due to high demand.",
      "Final acknowledgment: by confirming, I am authorised to book, all information is correct, and I accept the responsibilities and terms above. This confirmation is a binding agreement.",
    ],
  },
  {
    version: "tc-2026-03",
    publishedAt: "2026-03-01T00:00:00.000Z",
    paragraphs: [
      "Cancel or reschedule at least 24 hours before your booking to avoid a late-cancellation fee.",
      "Dogs must wear a collar with ID at all times.",
      "We may contact you or your vet if your dog becomes unwell; vet costs are the owner's responsibility.",
      "A 25% surcharge applies on public holidays and long weekends.",
    ],
  },
]

export const CATALOGUE_RULES: CatalogueRules = {
  memberDiscountPercent: 10,
  longWeekendSurchargePercent: 25,
  longWeekendDates: seededLongWeekends(),
  groomingSeniorAge: 10,
  groomingEntireMaleKg: 25,
  lapsedWeeksByCategoryId: {
    playcare: 6,
    adventures: 6,
    boarding: 12,
    "full-groom": 8,
    "tidy-up": 8,
    "wash-long": 8,
    "wash-short": 8,
    "nails-ears-teeth": 8,
  },
  chargeLimitCents: null,
}
