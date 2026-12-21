import { z } from "zod"

export const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, "Enter a coupon code.")
    .max(20, "That code is too long."),
})

export type CouponInput = z.input<typeof couponSchema>

/** Token returned by the hosted payment element. Card numbers never enter this schema. */
export const hostedPaymentSchema = z.object({
  token: z.string().trim().min(8, "Confirm a payment method."),
  save: z.boolean(),
})

export type HostedPaymentInput = z.input<typeof hostedPaymentSchema>
export type HostedPaymentValues = z.output<typeof hostedPaymentSchema>
