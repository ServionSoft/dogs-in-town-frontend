import { formatMoney } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import type { ServiceCategory } from "@/lib/types"

export function currentTermsVersion() {
  return getDb().currentTermsVersion
}

export function generalTerms() {
  const db = getDb()
  return db.termsVersions.find((version) => version.version === db.currentTermsVersion)?.paragraphs ?? []
}

export type Consent = { id: string; label: string; required: boolean; href?: string }

const GROUP_CARE_LINES = new Set<ServiceCategory["serviceLine"]>(["intro", "playcare", "adventures", "boarding", "pawties"])

export function consentsFor(category: ServiceCategory): Consent[] {
  const consents: Consent[] = [
    {
      id: "terms",
      label:
        "By confirming any booking or service I agree to the terms and conditions of The Dog's Group PTY Ltd, and I authorise The Dog's Group PTY Ltd to save my card on file and use it for future transactions.",
      required: true,
      href: process.env.NEXT_PUBLIC_TERMS_URL,
    },
  ]
  if (category.paymentMode === "deposit" && category.depositCents !== null) {
    consents.push({
      id: "deposit",
      label: `I understand the ${formatMoney(category.depositCents, { whole: true })} deposit is non-refundable, and that my card is saved to pay the balance and any no-show or late-cancellation fees.`,
      required: true,
    })
  }
  if (GROUP_CARE_LINES.has(category.serviceLine)) {
    consents.push({
      id: "vaccinations",
      label: "My dog's C5 vaccinations are up to date and they are free of fleas and contagious illness.",
      required: true,
    })
  }
  consents.push(
    {
      id: "photos",
      label: "Dogs in Town may use photos and videos of my dog for marketing.",
      required: false,
    },
    {
      id: "marketing",
      label: "Send me SMS and email marketing. Reply STOP to an SMS or click Unsubscribe in an email to opt out.",
      required: false,
    }
  )
  return consents
}
