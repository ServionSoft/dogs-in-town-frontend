import { ApiError } from "@/lib/api/client"
import type { CardChoice } from "@/lib/api/card-payments"
import type { Id } from "@/lib/types"

async function pending(): Promise<never> {
  throw new ApiError("INTEGRATION_PENDING", "Saved cards stay pending until Stripe is connected.")
}

export type CardChangeResult =
  | { outcome: "completed" }
  | { outcome: "requires_action"; challengeId: string }

export function removePaymentMethod(_methodId: Id): Promise<{ id: Id }> {
  return pending()
}

export function replacePaymentMethod(_methodId: Id, _cardChoice: CardChoice): Promise<CardChangeResult> {
  return pending()
}

export function completeCardReplacement(_challengeId: string, _approved: boolean): Promise<CardChangeResult> {
  return pending()
}
