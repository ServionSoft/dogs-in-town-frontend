import { ApiError } from "@/lib/api/client"
import { apiSend } from "@/lib/api/http"
import type { CardChoice } from "@/lib/api/card-payments"
import type { Id } from "@/lib/types"
import type { GiftCardPurchaseInput, MembershipPurchaseInput, PackagePurchaseInput } from "@/lib/validation/purchases"

export type PurchaseResult =
  | { outcome: "completed"; purchaseId: Id }
  | { outcome: "requires_action"; challengeId: string }

function pending(): never {
  throw new ApiError(
    "INTEGRATION_PENDING",
    "Online checkout stays pending until Stripe is connected. No payment has been taken."
  )
}

export function purchasePackage(_input: PackagePurchaseInput, _card: CardChoice | null) {
  return apiSend<PurchaseResult>("/api/v1/commerce/purchases/package", "POST").catch(() => pending())
}

export function purchaseMembership(_input: MembershipPurchaseInput, _card: CardChoice | null) {
  return apiSend<PurchaseResult>("/api/v1/commerce/purchases/membership", "POST").catch(() => pending())
}

export function purchaseGiftCard(_input: GiftCardPurchaseInput, _card: CardChoice | null) {
  return apiSend<PurchaseResult>("/api/v1/commerce/purchases/gift-card", "POST").catch(() => pending())
}

export function completePurchaseAuthentication(_challengeId: string, _approved: boolean) {
  return pending()
}
