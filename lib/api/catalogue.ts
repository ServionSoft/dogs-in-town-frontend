import { apiGet } from "@/lib/api/http"
import type {
  AddOn,
  GiftCardProduct,
  Id,
  MembershipPlan,
  PackageCategory,
  PackageProduct,
  ServiceCategory,
  Site,
  TransportZone,
} from "@/lib/types"

export function listSites() {
  return apiGet<Site[]>("/api/v1/sites")
}

export function listCategories(options?: { siteId?: Id; includeHidden?: boolean }) {
  const params = new URLSearchParams()
  if (options?.siteId) params.set("siteId", options.siteId)
  if (options?.includeHidden) params.set("includeHidden", "true")
  const query = params.toString()
  return apiGet<ServiceCategory[]>(`/api/v1/services${query ? `?${query}` : ""}`)
}

export function getCategoryBySlug(slug: string) {
  return apiGet<{ category: ServiceCategory; addOns: AddOn[]; sites: Site[] }>(`/api/v1/services/slug/${slug}`)
}

export function getCategoryById(id: Id) {
  return apiGet<{ category: ServiceCategory; addOns: AddOn[]; sites: Site[] }>(`/api/v1/services/${id}`)
}

export function listAddOns() {
  return apiGet<AddOn[]>("/api/v1/add-ons")
}

export type LocationSummary = Site & {
  services: Pick<ServiceCategory, "id" | "slug" | "name">[]
}

export function listLocations() {
  return apiGet<LocationSummary[]>("/api/v1/locations")
}

export function listPackageProducts() {
  return apiGet<PackageProduct[]>("/api/v1/packages")
}

export function getPackageCatalogue() {
  return apiGet<{ categories: PackageCategory[]; products: PackageProduct[]; rules: string[] }>(
    "/api/v1/packages/catalogue"
  )
}

export function listMembershipPlans() {
  return apiGet<MembershipPlan[]>("/api/v1/memberships/plans")
}

export function getMembershipCatalogue() {
  return apiGet<{
    plans: MembershipPlan[]
    planLabels: Record<string, string>
    rules: string[]
    memberDiscountPercent: number
  }>("/api/v1/memberships/catalogue")
}

export function listGiftCardProducts() {
  return apiGet<GiftCardProduct[]>("/api/v1/gift-cards/products")
}

export function listTransportZones() {
  return apiGet<TransportZone[]>("/api/v1/transport-zones")
}
