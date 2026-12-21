import type {
  CatalogueRules,
  GiftCardProduct,
  MembershipPlan,
  MembershipPlanType,
  PackageCategory,
  PackageProduct,
} from "@/lib/types"

type PackageSeed = {
  key: string
  name: string
  dogCount: 1 | 2
  transport: boolean
  adventure: boolean
  dayType: PackageProduct["dayType"]
  fiveVisits: number
  tenVisits: number
}

const PACKAGE_SEEDS: PackageSeed[] = [
  { key: "playcare", name: "Playcare full day", dogCount: 1, transport: false, adventure: false, dayType: "full", fiveVisits: 380, tenVisits: 730 },
  { key: "playcare-2", name: "Playcare full day, 2 dogs", dogCount: 2, transport: false, adventure: false, dayType: "full", fiveVisits: 670, tenVisits: 1250 },
  { key: "playcare-transport", name: "Playcare + transport", dogCount: 1, transport: true, adventure: false, dayType: "full", fiveVisits: 490, tenVisits: 920 },
  { key: "playcare-transport-2", name: "Playcare + transport, 2 dogs", dogCount: 2, transport: true, adventure: false, dayType: "full", fiveVisits: 905, tenVisits: 1710 },
  { key: "half-day", name: "Half-day Playcare", dogCount: 1, transport: false, adventure: false, dayType: "half", fiveVisits: 288, tenVisits: 560 },
  { key: "half-day-2", name: "Half-day Playcare, 2 dogs", dogCount: 2, transport: false, adventure: false, dayType: "half", fiveVisits: 500, tenVisits: 990 },
  { key: "adventure", name: "Adventure + Playcare", dogCount: 1, transport: false, adventure: true, dayType: "full", fiveVisits: 505, tenVisits: 980 },
  { key: "adventure-2", name: "Adventure + Playcare, 2 dogs", dogCount: 2, transport: false, adventure: true, dayType: "full", fiveVisits: 875, tenVisits: 1710 },
  { key: "adventure-transport", name: "Adventure + Playcare + transport", dogCount: 1, transport: true, adventure: true, dayType: "full", fiveVisits: 630, tenVisits: 1180 },
  { key: "adventure-transport-2", name: "Adventure + Playcare + transport, 2 dogs", dogCount: 2, transport: true, adventure: true, dayType: "full", fiveVisits: 1075, tenVisits: 2100 },
  { key: "adventure-only", name: "Adventure only + transport", dogCount: 1, transport: true, adventure: true, dayType: "adventure_only", fiveVisits: 355, tenVisits: 660 },
  { key: "adventure-only-2", name: "Adventure only + transport, 2 dogs", dogCount: 2, transport: true, adventure: true, dayType: "adventure_only", fiveVisits: 600, tenVisits: 1080 },
]

/** Seed shop groups. These replace the "Playcare" / "Adventures" sections that were fixed in code. */
export const PACKAGE_CATEGORIES: PackageCategory[] = [
  {
    id: "pkgcat-playcare",
    title: "Playcare",
    description: "Fun, safe and social days.",
    imageUrl: "/catalogue/package-playcare.png",
    sortOrder: 1,
    archived: false,
  },
  {
    id: "pkgcat-adventures",
    title: "Adventures",
    description: "Action-packed outdoor adventures and off-site outings.",
    imageUrl: "/catalogue/package-adventures.png",
    sortOrder: 2,
    archived: false,
  },
]

/** Old saved catalogues have no packageCategoryId; this is the grouping the shop used before. */
export function defaultPackageCategoryId(product: Pick<PackageProduct, "includesAdventure">) {
  return product.includesAdventure ? "pkgcat-adventures" : "pkgcat-playcare"
}

export const PACKAGE_PRODUCTS: PackageProduct[] = PACKAGE_SEEDS.flatMap((seed) => [
  {
    id: `pkg-${seed.key}-5`,
    name: `5 visits — ${seed.name}`,
    familyName: seed.name,
    visits: 5,
    validityMonths: 1,
    priceCents: seed.fiveVisits * 100,
    dogCount: seed.dogCount,
    includesTransport: seed.transport,
    includesAdventure: seed.adventure,
    dayType: seed.dayType,
    categoryIds: seed.adventure
      ? seed.dayType === "adventure_only"
        ? ["adventures"]
        : ["playcare", "adventures"]
      : ["playcare"],
    packageCategoryId: defaultPackageCategoryId({ includesAdventure: seed.adventure }),
  },
  {
    id: `pkg-${seed.key}-10`,
    name: `10 visits — ${seed.name}`,
    familyName: seed.name,
    visits: 10,
    validityMonths: 3,
    priceCents: seed.tenVisits * 100,
    dogCount: seed.dogCount,
    includesTransport: seed.transport,
    includesAdventure: seed.adventure,
    dayType: seed.dayType,
    categoryIds: seed.adventure
      ? seed.dayType === "adventure_only"
        ? ["adventures"]
        : ["playcare", "adventures"]
      : ["playcare"],
    packageCategoryId: defaultPackageCategoryId({ includesAdventure: seed.adventure }),
  },
])

export const PACKAGE_RULES = [
  "For returning clients who have completed the Intro Assessment.",
  "Valid Monday to Saturday.",
  "Final sale. Expiry is extended only with a vet certificate.",
  "2-dog passes include 15% off the second dog.",
  "After purchase, book online. We match each booking to your pass until it is used in full.",
  "A 25% surcharge applies on long weekends.",
  "Questions? Email woof@dogsintown.com.au.",
]

export const MEMBERSHIP_PLAN_LABELS: Record<MembershipPlanType, string> = {
  playcare: "Playcare",
  playcare_transport: "Playcare + transport",
  playcare_adventure: "Playcare + Adventure",
  playcare_adventure_transport: "Playcare + Adventure + transport",
}

const MEMBERSHIP_PRICES: Record<MembershipPlanType, number[]> = {
  playcare: [68, 132, 192, 248, 299, 347],
  playcare_transport: [89, 174, 243, 332, 404, 470],
  playcare_adventure: [89, 174, 255, 332, 404, 470],
  playcare_adventure_transport: [110, 210, 299, 390, 477, 560],
}

export const MEMBERSHIP_PLANS: MembershipPlan[] = (
  Object.keys(MEMBERSHIP_PRICES) as MembershipPlanType[]
).flatMap((planType) =>
  MEMBERSHIP_PRICES[planType].map((price, index) => ({
    id: `mem-${planType}-${index + 1}`,
    planType,
    name: `${MEMBERSHIP_PLAN_LABELS[planType]} — ${index + 1} visit${index === 0 ? "" : "s"} a week`,
    visitsPerWeek: index + 1,
    weeklyPriceCents: price * 100,
    setupFeeCents: price * 2 * 100,
  }))
)

export function membershipRules(rules: CatalogueRules) {
  return [
    "Charged weekly to your card. No lock-in contract.",
    "Setup fee of 2 weeks at full price.",
    "Visits reset weekly on your joining day and do not carry over.",
    `${rules.memberDiscountPercent}% off grooming and retail for members.`,
    "Upgrade or downgrade any time. Pauses need valid proof (for example medical or travel) and are subject to approval.",
    longWeekendLine(rules),
    "Questions? Email woof@dogsintown.com.au.",
  ]
}

function longWeekendLine(rules: CatalogueRules) {
  return `Valid on long weekends, but a ${rules.longWeekendSurchargePercent}% surcharge applies due to high demand.`
}

export function packageRules(rules: CatalogueRules) {
  return PACKAGE_RULES.map((line) => (line.includes("surcharge") ? longWeekendLine(rules) : line))
}

export const GIFT_CARD_PRODUCTS: GiftCardProduct[] = [
  { id: "gift-50", amountCents: 5000 },
  { id: "gift-100", amountCents: 10000 },
  { id: "gift-150", amountCents: 15000 },
]
