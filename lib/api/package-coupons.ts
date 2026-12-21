import { ApiError, notFound, parseInput, request } from "@/lib/api/client"
import { beginAdmin, commitAdmin } from "@/lib/api/admin-save"
import { effectiveClientId, requireSession } from "@/lib/api/guards"
import { formatMoney, todaySydney } from "@/lib/format"
import { getDb, saveCatalogue, type MockDb } from "@/lib/mock/db"
import type { PackageCouponStatus } from "@/lib/status"
import type { Cents, Id, IsoDate, PackageCoupon, PackageProduct } from "@/lib/types"
import {
  couponCheckSchema,
  normalizeCouponCode,
  packageCouponSchema,
  type CouponCheckInput,
  type PackageCouponInput,
} from "@/lib/validation/coupons"

export type PackageCouponRow = PackageCoupon & {
  status: PackageCouponStatus
  /** Null unless the coupon has a set number of uses. */
  usesLeft: number | null
  discountLabel: string
}

export type CouponQuote = {
  code: string
  discountLabel: string
  discountCents: Cents
  totalCents: Cents
}

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

export function couponUsesLeft(coupon: PackageCoupon) {
  return coupon.useType === "number_of_uses" ? Math.max(0, (coupon.maxUses ?? 0) - coupon.timesUsed) : null
}

export function couponStatus(coupon: PackageCoupon, today: IsoDate): PackageCouponStatus {
  if (!coupon.active) return "off"
  if (coupon.expiresOn !== null && coupon.expiresOn < today) return "expired"
  if (couponUsesLeft(coupon) === 0) return "used_up"
  return "active"
}

export function couponDiscountLabel(coupon: PackageCoupon) {
  return coupon.discountType === "percent" ? `${coupon.percentOff ?? 0}% off` : `${formatMoney(coupon.amountOffCents ?? 0)} off`
}

/** Percent over 100 or a fixed amount over the price only takes the price to $0, like the old portal. */
export function couponDiscountCents(coupon: PackageCoupon, priceCents: Cents): Cents {
  const raw =
    coupon.discountType === "percent"
      ? Math.round((priceCents * (coupon.percentOff ?? 0)) / 100)
      : (coupon.amountOffCents ?? 0)
  return Math.max(0, Math.min(priceCents, raw))
}

/** Same checks, in the same order, as the old portal's /package/checkCoupon. Throws a friendly error. */
export function quotePackageCoupon(db: MockDb, clientId: Id, product: PackageProduct, rawCode: string) {
  const code = normalizeCouponCode(rawCode)
  const coupon = db.packageCoupons.find((candidate) => candidate.code === code)
  if (!coupon) fail("COUPON_INVALID", "This coupon code is not valid.")
  if (!coupon.packageIds.includes(product.id)) fail("COUPON_NOT_FOR_PACKAGE", `This coupon can't be used for ${product.name}.`)
  const status = couponStatus(coupon, todaySydney())
  if (status === "off") fail("COUPON_OFF", "This coupon is no longer available.")
  if (status === "expired") fail("COUPON_EXPIRED", "This coupon has expired.")
  if (status === "used_up") fail("COUPON_USED_UP", "This coupon has reached its use limit.")
  if (coupon.useType === "one_per_user" && coupon.redeemedByClientIds.includes(clientId)) {
    fail("COUPON_ALREADY_USED", "You have already used this coupon.")
  }
  const discountCents = couponDiscountCents(coupon, product.priceCents)
  return {
    coupon,
    quote: {
      code: coupon.code,
      discountLabel: couponDiscountLabel(coupon),
      discountCents,
      totalCents: product.priceCents - discountCents,
    } satisfies CouponQuote,
  }
}

/** Counts one use after a successful payment. */
export function redeemPackageCoupon(db: MockDb, couponId: Id, clientId: Id) {
  const coupon = db.packageCoupons.find((candidate) => candidate.id === couponId)
  if (!coupon) return
  coupon.timesUsed += 1
  if (!coupon.redeemedByClientIds.includes(clientId)) coupon.redeemedByClientIds.push(clientId)
  saveCatalogue()
}

/** Checkout: check a code for one package before paying. Nothing is used up yet. */
export function checkPackageCoupon(input: CouponCheckInput) {
  return request((): CouponQuote => {
    const values = parseInput(couponCheckSchema, input)
    const clientId = effectiveClientId(requireSession())
    const db = getDb()
    const product = db.packageProducts.find((candidate) => candidate.id === values.productId) ?? notFound("Package")
    return quotePackageCoupon(db, clientId, product, values.code).quote
  })
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

function toRow(coupon: PackageCoupon, today: IsoDate): PackageCouponRow {
  return {
    ...coupon,
    status: couponStatus(coupon, today),
    usesLeft: couponUsesLeft(coupon),
    discountLabel: couponDiscountLabel(coupon),
  }
}

const STATUS_ORDER: Record<PackageCouponStatus, number> = { active: 0, used_up: 1, expired: 2, off: 3 }

/** Active coupons first, then by end date (no end date last), like the old admin list. */
export function listPackageCoupons(options: { query?: string } = {}) {
  return request(() => {
    beginAdmin("coupons.manage")
    const today = todaySydney()
    const query = normalizeCouponCode(options.query ?? "")
    return getDb()
      .packageCoupons.filter((coupon) => !query || coupon.code.includes(query))
      .map((coupon) => toRow(coupon, today))
      .sort(
        (a, b) =>
          STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
          (a.expiresOn ?? "9999-12-31").localeCompare(b.expiresOn ?? "9999-12-31") ||
          a.code.localeCompare(b.code)
      )
  })
}

function parseCoupon(db: MockDb, input: PackageCouponInput, ignoreId: Id | null) {
  const data = parseInput(packageCouponSchema, input)
  if (db.packageCoupons.some((coupon) => coupon.code === data.code && coupon.id !== ignoreId)) {
    fail("VALIDATION_ERROR", "This coupon code is already used. Choose another code.")
  }
  let percentOff: number | null = null
  let amountOffCents: Cents | null = null
  if (data.discountType === "percent") {
    percentOff = Number(data.discountValue)
    if (!Number.isInteger(percentOff) || percentOff < 1 || percentOff > 100) {
      fail("VALIDATION_ERROR", "Enter a percent from 1 to 100.")
    }
  } else {
    if (!/^\d+(\.\d{1,2})?$/.test(data.discountValue)) fail("VALIDATION_ERROR", "Enter the discount in dollars.")
    amountOffCents = Math.round(Number(data.discountValue) * 100)
    if (amountOffCents <= 0) fail("VALIDATION_ERROR", "Enter a discount greater than $0.")
  }
  if (data.useType === "number_of_uses" && data.maxUses === null) fail("VALIDATION_ERROR", "Enter how many times the coupon can be used.")
  const known = new Set(db.packageProducts.map((product) => product.id))
  const packageIds = [...new Set(data.packageIds)]
  if (packageIds.some((id) => !known.has(id))) fail("VALIDATION_ERROR", "Choose packages from the list.")
  return {
    code: data.code,
    discountType: data.discountType,
    percentOff,
    amountOffCents,
    useType: data.useType,
    maxUses: data.useType === "number_of_uses" ? data.maxUses : null,
    expiresOn: data.expiresOn || null,
    packageIds,
    active: data.active,
  }
}

export function createPackageCoupon(input: PackageCouponInput) {
  return request(() => {
    const session = beginAdmin("coupons.manage")
    const db = getDb()
    const fields = parseCoupon(db, input, null)
    const coupon: PackageCoupon = {
      id: `pcoupon-live-${Date.now()}`,
      ...fields,
      timesUsed: 0,
      redeemedByClientIds: [],
      createdAt: new Date().toISOString(),
    }
    db.packageCoupons.push(coupon)
    commitAdmin(session, "coupon.create", "package_coupon", coupon.id, `Created coupon ${coupon.code} (${couponDiscountLabel(coupon)}).`)
    return { id: coupon.id }
  })
}

/** Edits keep the use count, unlike the old portal which reset "times left" on every save. */
export function updatePackageCoupon(couponId: Id, input: PackageCouponInput) {
  return request(() => {
    const session = beginAdmin("coupons.manage")
    const db = getDb()
    const coupon = db.packageCoupons.find((candidate) => candidate.id === couponId) ?? notFound("Coupon")
    Object.assign(coupon, parseCoupon(db, input, coupon.id))
    commitAdmin(session, "coupon.update", "package_coupon", coupon.id, `Updated coupon ${coupon.code} (${couponDiscountLabel(coupon)}).`)
    return { id: coupon.id }
  })
}

/** Turning a coupon off keeps its history; it can be turned on again. */
export function setPackageCouponActive(couponId: Id, active: boolean) {
  return request(() => {
    const session = beginAdmin("coupons.manage")
    const coupon = getDb().packageCoupons.find((candidate) => candidate.id === couponId) ?? notFound("Coupon")
    coupon.active = active
    commitAdmin(session, "coupon.toggle", "package_coupon", coupon.id, `Turned coupon ${coupon.code} ${active ? "on" : "off"}.`)
    return { id: coupon.id, active }
  })
}
