import { parseInput } from "@/lib/api/client"
import { apiGet, apiSend } from "@/lib/api/http"
import type { CatalogueRules, Id } from "@/lib/types"
import {
  giftCardSchema,
  membershipSchema,
  packageSchema,
  rulesSchema,
  type GiftCardInput,
  type MembershipInput,
  type PackageInput,
  type RulesInput,
} from "@/lib/validation/admin"

export function updatePackage(productId: Id, input: PackageInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/packages/${productId}`, "PATCH", parseInput(packageSchema, input))
}

export function updateMembershipPlan(planId: Id, input: MembershipInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/memberships/${planId}`, "PATCH", parseInput(membershipSchema, input))
}

export function updateGiftCardProduct(productId: Id, input: GiftCardInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/gift-card-products/${productId}`, "PATCH", parseInput(giftCardSchema, input))
}

export function listIssuedGiftCards() {
  return apiGet<{ id: Id; code: string; amountCents: number; balanceCents: number; recipientName: string; createdAt: string }[]>(
    "/api/v1/admin/gift-cards"
  )
}

export function getCatalogueRules() {
  return apiGet<CatalogueRules>("/api/v1/catalogue-rules")
}

export function updateCatalogueRules(input: RulesInput) {
  return apiSend<{ chargeLimitCents: number | null }>("/api/v1/admin/rules", "PATCH", parseInput(rulesSchema, input))
}
