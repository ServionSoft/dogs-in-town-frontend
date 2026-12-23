import { apiSend } from "@/lib/api/http"
import type { AddOnOption } from "@/lib/api/booking-context"
import type { SavedCard } from "@/lib/api/card-payments"
import type { BookingDraft } from "@/lib/booking/draft"
import type { CheckoutTotals } from "@/lib/booking/checkout-totals"
import type { FormSection } from "@/lib/booking/forms"
import type { Id, PurchaseFlow } from "@/lib/types"

export type RedemptionKind = "pass" | "membership"

export type RedemptionOption = {
  kind: RedemptionKind
  id: Id
  label: string
  detail: string
  unavailableReason: string | null
}

export type CheckoutChoice = {
  redemption: { kind: RedemptionKind; id: Id } | null
  couponCode: string | null
  useWallet: boolean
}

export type { SavedCard }

export type CheckoutOptions = {
  flow: PurchaseFlow
  cardRequiredForBalance: boolean
  redemptions: RedemptionOption[]
  walletBalanceCents: number
  savedCards: SavedCard[]
}

export function getAddOnOptions(draft: BookingDraft) {
  return apiSend<AddOnOption[]>("/api/v1/checkout/add-ons", "POST", draft)
}

export function getDetailsForm(draft: BookingDraft) {
  return apiSend<FormSection[]>("/api/v1/checkout/details", "POST", { draft })
}

export function getCheckoutOptions(draft: BookingDraft) {
  return apiSend<CheckoutOptions>("/api/v1/checkout/options", "POST", { draft })
}

export function previewCheckout(draft: BookingDraft, choice: CheckoutChoice) {
  return apiSend<CheckoutTotals>("/api/v1/checkout/preview", "POST", { draft, choice })
}
