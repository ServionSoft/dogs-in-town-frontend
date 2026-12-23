import { ApiError } from "@/lib/api/client"
import type { CardChoice, SavedCard } from "@/lib/api/card-payments"
import { apiGet } from "@/lib/api/http"
import type { Id, PaymentStatus } from "@/lib/types"
import type { CustomChargeInput } from "@/lib/validation/custom-charge"

export type ChargeableClient = { id: Id; name: string; email: string; phone: string; homeSiteId: Id }
export type CustomChargeClient = ChargeableClient & { savedCards: SavedCard[] }
export type CustomChargeResult =
  | { outcome: "completed"; paymentId: Id; amountCents: number }
  | { outcome: "requires_action"; challengeId: string; amountCents: number }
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

export async function chargeCustomAmount(_input: CustomChargeInput, _cardChoice: CardChoice): Promise<CustomChargeResult> {
  throw new ApiError("INTEGRATION_PENDING", "Custom card charges stay pending until Stripe is connected. No payment has been taken.")
}

export async function completeCustomCharge(_challengeId: string, _approved: boolean): Promise<CustomChargeResult> {
  throw new ApiError("INTEGRATION_PENDING", "Custom card charges stay pending until Stripe is connected. No payment has been taken.")
}

export function listRecentCustomCharges() {
  return apiGet<CustomChargeRow[]>("/api/v1/pay/staff/custom")
}
