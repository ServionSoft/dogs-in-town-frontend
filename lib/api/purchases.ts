import { ApiError } from "@/lib/api/client"
import { apiSend } from "@/lib/api/http"
import type { CardChoice } from "@/lib/api/card-payments"
import type { Id } from "@/lib/types"
import type { GiftCardPurchaseInput, MembershipPurchaseInput, PackagePurchaseInput } from "@/lib/validation/purchases"

export type PurchaseResult =
  | { outcome: "completed"; purchaseId: Id }
  | { outcome: "requires_action"; challengeId: string }
  | { outcome: "requires_checkout"; purchaseId: Id; checkoutUrl: string; guestToken?: string | null }

function pending(): never {
  throw new ApiError(
    "INTEGRATION_PENDING",
    "Online checkout stays pending until Stripe is connected. No payment has been taken."
  )
}

async function sendPurchase(path: string, input: unknown) {
  try {
    const result = await apiSend<PurchaseResult>(path, "POST", input)
    if (result.outcome === "requires_checkout") {
      window.location.assign(result.checkoutUrl)
    }
    return result
  } catch (error) {
    if (error instanceof ApiError && error.code === "INTEGRATION_PENDING") throw error
    throw error
  }
}

export function purchasePackage(input: PackagePurchaseInput, _card: CardChoice | null) {
  return sendPurchase("/api/v1/commerce/purchases/package", input)
}

export function purchaseMembership(input: MembershipPurchaseInput, _card: CardChoice | null) {
  return sendPurchase("/api/v1/commerce/purchases/membership", input)
}

export function purchaseGiftCard(input: GiftCardPurchaseInput, _card: CardChoice | null) {
  return sendPurchase("/api/v1/commerce/purchases/gift-card", input)
}

export function completePurchaseAuthentication(_challengeId: string, _approved: boolean) {
  return pending()
}
