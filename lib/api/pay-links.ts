import { ApiError } from "@/lib/api/client"
import type { CardChoice } from "@/lib/api/card-payments"
import { apiGet, apiSend } from "@/lib/api/http"

export type PayLinkView = {
  token: string
  state: "payable" | "expired" | "paid"
  title: string
  reference: string
  amountCents: number
}

export function getPaymentLink(token: string) {
  return apiGet<PayLinkView>(`/api/v1/pay/links/${token}`)
}

export type PayLinkResult =
  | { outcome: "completed"; view: PayLinkView }
  | { outcome: "requires_action"; challengeId: string }
  | { outcome: "requires_checkout"; checkoutUrl: string }

export async function payByLink(token: string, _cardChoice: CardChoice): Promise<PayLinkResult> {
  const result = await apiSend<PayLinkResult>(`/api/v1/pay/links/${token}/pay`, "POST")
  if (result.outcome === "requires_checkout") {
    window.location.assign(result.checkoutUrl)
  }
  return result
}

export async function completePayLink(_challengeId: string, _approved: boolean): Promise<{ outcome: "completed"; view: PayLinkView }> {
  throw new ApiError("INTEGRATION_PENDING", "Card payment stays pending until Stripe is connected. No payment has been taken.")
}
