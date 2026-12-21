import type {
  Membership,
  MembershipPlan,
  PackagePass,
  PackageProduct,
  ServiceCategory,
  ServiceVariant,
} from "@/lib/types"

const HALF_DAY_MAX_MINUTES = 300

/** Which package passes can pay for a visit. An explicit service list is checked first. */
export function passCovers(product: PackageProduct, category: ServiceCategory, variant: ServiceVariant) {
  if (product.categoryIds && product.categoryIds.length > 0 && !product.categoryIds.includes(category.id)) return false
  if (product.categoryIds?.includes(category.id) && category.serviceLine !== "playcare" && category.serviceLine !== "adventures") {
    return product.dogCount === variant.dogCount
  }
  if (product.dogCount !== variant.dogCount) return false
  if (product.includesTransport !== variant.includesTransport) return false
  if (category.serviceLine === "playcare") {
    const dayType = variant.durationMinutes <= HALF_DAY_MAX_MINUTES ? "half" : "full"
    return !product.includesAdventure && product.dayType === dayType
  }
  if (category.serviceLine === "adventures") {
    const adventureOnly = variant.durationMinutes <= HALF_DAY_MAX_MINUTES
    return product.includesAdventure && (product.dayType === "adventure_only") === adventureOnly
  }
  return false
}

/** Memberships are single-dog and cover full-day Playcare, plus Adventures on adventure plans. */
export function membershipCovers(plan: MembershipPlan, category: ServiceCategory, variant: ServiceVariant) {
  if (variant.dogCount !== 1 || variant.durationMinutes <= HALF_DAY_MAX_MINUTES) return false
  const withTransport = plan.planType.endsWith("_transport")
  if (withTransport !== variant.includesTransport) return false
  if (category.serviceLine === "playcare") return true
  return category.serviceLine === "adventures" && plan.planType.startsWith("playcare_adventure")
}

export function passVisitsLeft(pass: PackagePass) {
  return pass.visitsTotal - pass.visitsUsed
}

export function membershipVisitsLeft(membership: Membership, plan: MembershipPlan) {
  return Math.max(0, plan.visitsPerWeek - membership.visitsUsedThisWeek)
}
