import { apiGet, apiSend } from "@/lib/api/http"
import { todaySydney } from "@/lib/format"
import type { PackageCouponStatus } from "@/lib/status"
import type { Cents, Id, IsoDate, PackageCoupon } from "@/lib/types"
import { couponCheckSchema, packageCouponSchema, type CouponCheckInput, type PackageCouponInput } from "@/lib/validation/coupons"
import { parseInput } from "@/lib/api/client"
import { formatMoney } from "@/lib/format"

export type PackageCouponRow = PackageCoupon & {
  status: PackageCouponStatus
  usesLeft: number | null
  discountLabel: string
}

export type CouponQuote = {
  code: string
  discountLabel: string
  discountCents: Cents
  totalCents: Cents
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

export function checkPackageCoupon(input: CouponCheckInput) {
  return apiSend<CouponQuote>("/api/v1/commerce/coupons/check", "POST", parseInput(couponCheckSchema, input))
}

export async function listPackageCoupons(options: { query?: string } = {}) {
  const rows = await apiGet<PackageCoupon[]>("/api/v1/admin/coupons")
  const today = todaySydney()
  const query = (options.query ?? "").trim().toUpperCase()
  return rows
    .filter((coupon) => !query || coupon.code.includes(query))
    .map((coupon) => ({
      ...coupon,
      status: couponStatus(coupon, today),
      usesLeft: couponUsesLeft(coupon),
      discountLabel: couponDiscountLabel(coupon),
    }))
}

export function createPackageCoupon(input: PackageCouponInput) {
  return apiSend<{ id: Id }>("/api/v1/admin/coupons", "POST", parseInput(packageCouponSchema, input))
}

export function updatePackageCoupon(couponId: Id, input: PackageCouponInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/coupons/${couponId}`, "PATCH", parseInput(packageCouponSchema, input))
}

export function setPackageCouponActive(couponId: Id, active: boolean) {
  return apiSend<{ id: Id; active: boolean }>(`/api/v1/admin/coupons/${couponId}`, "PATCH", { active })
}
