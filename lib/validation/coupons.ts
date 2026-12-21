import { z } from "zod"

export function normalizeCouponCode(value: string) {
  return value.trim().toUpperCase()
}

/** What the admin coupon form sends. Amounts are typed text; the API checks and converts them. */
export const packageCouponSchema = z.object({
  code: z
    .string()
    .transform(normalizeCouponCode)
    .pipe(z.string().regex(/^[A-Z0-9_-]{3,30}$/, "Use 3 to 30 letters, numbers, - or _ for the code.")),
  discountType: z.enum(["percent", "fixed_amount"]),
  /** Percent ("15") or dollars ("50.00"), depending on discountType. */
  discountValue: z.string().trim().min(1, "Enter the discount."),
  useType: z.enum(["one_per_user", "number_of_uses", "unlimited"]),
  /** Only used for "number_of_uses". */
  maxUses: z.number().int().min(1, "Allow at least 1 use.").max(100_000).nullable(),
  /** YYYY-MM-DD, or empty for no end date. */
  expiresOn: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value), "Choose an end date, or leave it empty."),
  packageIds: z.array(z.string()).min(1, "Choose at least one package."),
  active: z.boolean(),
})

export const couponCheckSchema = z.object({
  productId: z.string().trim().min(1),
  code: z.string().transform(normalizeCouponCode).pipe(z.string().min(1, "Enter a coupon code.").max(30)),
})

export type PackageCouponInput = z.input<typeof packageCouponSchema>
export type CouponCheckInput = z.input<typeof couponCheckSchema>
