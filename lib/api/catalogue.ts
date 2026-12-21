import { notFound, request } from "@/lib/api/client"
import { requireCapability } from "@/lib/api/guards"
import { isPackageOnSale, visiblePackageCategories } from "@/lib/api/package-categories"
import { getDb } from "@/lib/mock/db"
import { membershipRules, MEMBERSHIP_PLAN_LABELS, packageRules } from "@/lib/mock/products"
import type { Id, ServiceCategory, Site } from "@/lib/types"

export function listSites() {
  return request(() => getDb().sites)
}

export function listCategories(options?: { siteId?: Id; includeHidden?: boolean }) {
  return request(() => {
    if (options?.includeHidden) requireCapability("catalogue.manage")
    const db = getDb()
    const site = options?.siteId
      ? db.sites.find((candidate) => candidate.id === options.siteId)
      : null
    return db.categories
      .filter((category) => options?.includeHidden || category.visible !== false)
      .filter((category) => !site || site.categoryIds.includes(category.id))
      .sort((a, b) => a.sortOrder - b.sortOrder)
  })
}

function categoryDetail(match: (category: ServiceCategory) => boolean, publicOnly: boolean) {
  const db = getDb()
  const category = db.categories.find(match)
  if (!category || (publicOnly && category.visible === false)) notFound("Service")
  return {
    category,
    addOns: db.addOns.filter((addOn) => category.addOnIds.includes(addOn.id)),
    sites: db.sites.filter((site) => site.categoryIds.includes(category.id)),
  }
}

export function getCategoryBySlug(slug: string) {
  return request(() => categoryDetail((category) => category.slug === slug, true))
}

export function getCategoryById(id: Id) {
  return request(() => categoryDetail((category) => category.id === id, false))
}

export function listAddOns() {
  return request(() => getDb().addOns)
}

export type LocationSummary = Site & {
  services: Pick<ServiceCategory, "id" | "slug" | "name">[]
}

export function listLocations() {
  return request<LocationSummary[]>(() => {
    const db = getDb()
    const categories = [...db.categories].sort((a, b) => a.sortOrder - b.sortOrder)
    return db.sites.map((site) => ({
      ...site,
      services: categories
        .filter((category) => site.categoryIds.includes(category.id))
        .map(({ id, slug, name }) => ({ id, slug, name })),
    }))
  })
}

export function listPackageProducts() {
  return request(() => getDb().packageProducts)
}

export function getPackageCatalogue() {
  return request(() => {
    const db = getDb()
    return {
      categories: visiblePackageCategories(db),
      products: db.packageProducts.filter((product) => isPackageOnSale(db, product)),
      rules: packageRules(db.rules),
    }
  })
}

export function listMembershipPlans() {
  return request(() => getDb().membershipPlans)
}

export function getMembershipCatalogue() {
  return request(() => {
    const db = getDb()
    return {
      plans: db.membershipPlans,
      planLabels: MEMBERSHIP_PLAN_LABELS,
      rules: membershipRules(db.rules),
      memberDiscountPercent: db.rules.memberDiscountPercent,
    }
  })
}

export function listGiftCardProducts() {
  return request(() => getDb().giftCardProducts)
}

export function listTransportZones() {
  return request(() => getDb().transportZones)
}
