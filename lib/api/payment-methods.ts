import { ApiError } from "@/lib/api/client"
import type { CardChoice } from "@/lib/api/card-payments"
import { apiSend } from "@/lib/api/http"
import type { Id } from "@/lib/types"

export type CardChangeResult =
  | { outcome: "completed" }
  | { outcome: "requires_action"; challengeId: string }
  | { outcome: "requires_checkout"; checkoutUrl: string }

async function startSetup(replaceMethodId?: string): Promise<CardChangeResult> {
  const result = await apiSend<{ checkoutUrl: string }>("/api/v1/commerce/payment-methods/setup", "POST", {
    replaceMethodId,
  })
  if (!result.checkoutUrl) {
    throw new ApiError("INTEGRATION_PENDING", "Saved cards stay pending until Stripe is connected.")
  }
  window.location.assign(result.checkoutUrl)
  return { outcome: "requires_checkout", checkoutUrl: result.checkoutUrl }
}

export function removePaymentMethod(methodId: Id): Promise<{ id: Id }> {
  return apiSend<{ id: Id }>(`/api/v1/commerce/payment-methods/${methodId}`, "DELETE")
}

export function replacePaymentMethod(methodId: Id, _cardChoice: CardChoice): Promise<CardChangeResult> {
  return startSetup(methodId)
}

export function addPaymentMethod(): Promise<CardChangeResult> {
  return startSetup()
}

export function completeCardReplacement(_challengeId: string, _approved: boolean): Promise<CardChangeResult> {
  throw new ApiError("INTEGRATION_PENDING", "Card authentication is completed on Stripe Checkout.")
}
