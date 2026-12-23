import { parseInput } from "@/lib/api/client"
import { apiSend } from "@/lib/api/http"
import type { Id } from "@/lib/types"
import {
  addOnSchema,
  categoryCommercialSchema,
  categoryContentSchema,
  siteSchema,
  variantSchema,
  weightBandSchema,
  type AddOnInput,
  type CategoryCommercialInput,
  type CategoryContentInput,
  type SiteInput,
  type VariantInput,
  type WeightBandInput,
} from "@/lib/validation/admin"

export function updateSite(siteId: Id, input: SiteInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/sites/${siteId}`, "PATCH", parseInput(siteSchema, input))
}

export function createSite(input: SiteInput) {
  return apiSend<{ id: Id }>("/api/v1/admin/sites", "POST", parseInput(siteSchema, input))
}

export function createService(input: {
  name: string
  shortDescription: string
  serviceLine: string
  flow: "instant" | "request"
  paymentMode: "full" | "deposit"
  calendarName: string
  priceCents: number
  durationMinutes: number
}) {
  return apiSend<{ id: Id }>("/api/v1/admin/services", "POST", input)
}

export function updateCategoryContent(categoryId: Id, input: CategoryContentInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/services/${categoryId}/content`, "PATCH", parseInput(categoryContentSchema, input))
}

export function updateCategoryCommercial(categoryId: Id, input: CategoryCommercialInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/services/${categoryId}/commercial`, "PATCH", parseInput(categoryCommercialSchema, input))
}

export function updateVariant(categoryId: Id, variantId: Id, input: VariantInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/services/${categoryId}/variants/${variantId}`, "PATCH", parseInput(variantSchema, input))
}

export function updateWeightBand(categoryId: Id, bandId: Id, input: WeightBandInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/services/${categoryId}/bands/${bandId}`, "PATCH", parseInput(weightBandSchema, input))
}

export function updateAddOn(addOnId: Id, input: AddOnInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/add-ons/${addOnId}`, "PATCH", parseInput(addOnSchema, input))
}

export function createAddOn(input: AddOnInput & { groupName: string }) {
  const parsed = parseInput(addOnSchema, input)
  return apiSend<{ id: Id }>("/api/v1/admin/add-ons", "POST", {
    name: parsed.name,
    groupName: input.groupName,
    priceCents: parsed.price,
    isFromPrice: parsed.isFromPrice,
    paymentTiming: parsed.paymentTiming,
    categoryIds: parsed.categoryIds,
  })
}
