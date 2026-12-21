import { addDays, MOCK_TODAY, sydneyDateTime } from "@/lib/mock/dates"
import { PACKAGE_PRODUCTS } from "@/lib/mock/products"
import type { Coupon, PackageCoupon } from "@/lib/types"

export const COUPONS: Coupon[] = [
  {
    code: "FREEINTRO",
    label: "Free Intro Assessment",
    percentOff: 100,
    categoryIds: ["intro"],
    expiresOn: null,
  },
  {
    code: "WINTER20",
    label: "Winter 20% off",
    percentOff: 20,
    categoryIds: null,
    expiresOn: addDays(MOCK_TODAY, -30),
  },
]

const TEN_VISIT_PACKAGE_IDS = PACKAGE_PRODUCTS.filter((product) => product.visits === 10).map((product) => product.id)
const PLAYCARE_PACKAGE_IDS = PACKAGE_PRODUCTS.filter((product) => !product.includesAdventure).map((product) => product.id)

/** Seed package coupons; admins manage them on /admin/coupons. */
export const PACKAGE_COUPONS: PackageCoupon[] = [
  {
    id: "pcoupon-welcome",
    code: "PACKWELCOME",
    discountType: "percent",
    percentOff: 10,
    amountOffCents: null,
    useType: "one_per_user",
    maxUses: null,
    timesUsed: 4,
    redeemedByClientIds: [],
    expiresOn: null,
    packageIds: PACKAGE_PRODUCTS.map((product) => product.id),
    active: true,
    createdAt: sydneyDateTime(addDays(MOCK_TODAY, -90), 9),
  },
  {
    id: "pcoupon-save50",
    code: "SAVE50",
    discountType: "fixed_amount",
    percentOff: null,
    amountOffCents: 5000,
    useType: "number_of_uses",
    maxUses: 20,
    timesUsed: 3,
    redeemedByClientIds: [],
    expiresOn: addDays(MOCK_TODAY, 60),
    packageIds: TEN_VISIT_PACKAGE_IDS,
    active: true,
    createdAt: sydneyDateTime(addDays(MOCK_TODAY, -20), 9),
  },
  {
    id: "pcoupon-spring15",
    code: "SPRING15",
    discountType: "percent",
    percentOff: 15,
    amountOffCents: null,
    useType: "unlimited",
    maxUses: null,
    timesUsed: 11,
    redeemedByClientIds: [],
    expiresOn: addDays(MOCK_TODAY, -10),
    packageIds: PLAYCARE_PACKAGE_IDS,
    active: true,
    createdAt: sydneyDateTime(addDays(MOCK_TODAY, -120), 9),
  },
]
