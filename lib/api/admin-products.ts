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

export function createPackage(input: PackageInput & { familyName: string }) {
  const parsed = parseInput(packageSchema, input)
  return apiSend<{ id: Id }>("/api/v1/admin/packages", "POST", {
    name: parsed.name,
    familyName: input.familyName,
    visits: parsed.visits,
    validityMonths: parsed.validityMonths,
    priceCents: parsed.price,
    dogCount: parsed.dogCount,
    includesTransport: parsed.includesTransport,
    includesAdventure: parsed.includesAdventure,
    dayType: parsed.dayType,
    categoryIds: parsed.categoryIds,
    packageCategoryId: parsed.packageCategoryId,
  })
}

export function updateMembershipPlan(planId: Id, input: MembershipInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/memberships/${planId}`, "PATCH", parseInput(membershipSchema, input))
}

export function createMembershipPlan(input: MembershipInput & { name: string; planType: string }) {
  const parsed = parseInput(membershipSchema, input)
  return apiSend<{ id: Id }>("/api/v1/admin/memberships", "POST", {
    name: input.name,
    planType: input.planType,
    visitsPerWeek: parsed.visitsPerWeek,
    weeklyPriceCents: parsed.weeklyPrice,
    setupFeeCents: parsed.setupFee,
  })
}

export function updateGiftCardProduct(productId: Id, input: GiftCardInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/gift-card-products/${productId}`, "PATCH", parseInput(giftCardSchema, input))
}

export function createGiftCardProduct(input: GiftCardInput) {
  const parsed = parseInput(giftCardSchema, input)
  return apiSend<{ id: Id }>("/api/v1/admin/gift-card-products", "POST", { amountCents: parsed.amount })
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
