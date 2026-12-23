import { ApiError } from "@/lib/api/client"
import type { CardChoice, SavedCard } from "@/lib/api/card-payments"
import { apiGet, apiSend } from "@/lib/api/http"
import type { Id, PaymentStatus } from "@/lib/types"
import type { CustomChargeInput } from "@/lib/validation/custom-charge"
import { customChargeSchema } from "@/lib/validation/custom-charge"

export type ChargeableClient = { id: Id; name: string; email: string; phone: string; homeSiteId: Id }
export type CustomChargeClient = ChargeableClient & { savedCards: SavedCard[] }
export type CustomChargeResult =
  | { outcome: "completed"; paymentId: Id; amountCents: number }
  | { outcome: "requires_action"; challengeId: string; amountCents: number }
  | { outcome: "requires_checkout"; checkoutUrl: string; paymentId: Id; amountCents: number }
export type CustomChargeRow = {
  id: Id
  createdAt: string
  clientName: string
  siteName: string
  staffName: string
  amountCents: number
  status: PaymentStatus
  reason: string
}

export function searchChargeableClients(query: string) {
  return apiGet<ChargeableClient[]>(`/api/v1/pay/staff/custom/clients?query=${encodeURIComponent(query)}`)
}

export function getCustomChargeClient(clientId: Id) {
  return apiGet<CustomChargeClient>(`/api/v1/pay/staff/custom/clients/${clientId}`)
}

export function listCustomChargeSites() {
  return apiGet<{ id: Id; name: string }[]>("/api/v1/pay/staff/custom/sites")
}

export async function chargeCustomAmount(input: CustomChargeInput, cardChoice: CardChoice): Promise<CustomChargeResult> {
  const parsed = customChargeSchema.parse(input)
  const result = await apiSend<CustomChargeResult>("/api/v1/pay/staff/custom", "POST", {
    clientId: parsed.clientId,
    siteId: parsed.siteId,
    amountCents: parsed.amount,
    reason: parsed.reason,
    paymentMethodId: cardChoice.kind === "saved" ? cardChoice.paymentMethodId : undefined,
  })
  if (result.outcome === "requires_checkout") {
    window.location.assign(result.checkoutUrl)
  }
  return result
}

export async function completeCustomCharge(_challengeId: string, _approved: boolean): Promise<CustomChargeResult> {
  throw new ApiError("INTEGRATION_PENDING", "Card authentication is completed on Stripe Checkout.")
}

export function listRecentCustomCharges() {
  return apiGet<CustomChargeRow[]>("/api/v1/pay/staff/custom")
}
