import { ApiError } from "@/lib/api/client"
import type { CardChoice } from "@/lib/api/card-payments"
import { apiGet } from "@/lib/api/http"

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

export async function payByLink(_token: string, _cardChoice: CardChoice): Promise<PayLinkResult> {
  throw new ApiError("INTEGRATION_PENDING", "Card payment stays pending until Stripe is connected. No payment has been taken.")
}

export async function completePayLink(_challengeId: string, _approved: boolean): Promise<{ outcome: "completed"; view: PayLinkView }> {
  throw new ApiError("INTEGRATION_PENDING", "Card payment stays pending until Stripe is connected. No payment has been taken.")
}
