import { z } from "zod"

/** Safety cap for one custom charge. The old portal had no cap; see PLAN.md open questions. */
export const CUSTOM_CHARGE_MAX_CENTS = 500_000

export const customChargeSchema = z.object({
  clientId: z.string().trim().min(1, "Choose a client."),
  siteId: z.string().trim().min(1, "Choose a location."),
  /** Dollars as typed, e.g. "45.00". */
  amount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Enter the amount in dollars.")
    .transform((value) => Math.round(Number(value) * 100))
    .refine((cents) => cents > 0, "Enter an amount greater than $0.")
    .refine((cents) => cents <= CUSTOM_CHARGE_MAX_CENTS, "One custom charge can be at most $5,000."),
  reason: z.string().trim().min(5, "Write the reason for this charge (at least 5 characters).").max(300, "Keep the reason under 300 characters."),
})

export type CustomChargeInput = z.input<typeof customChargeSchema>
export type CustomChargeValues = z.output<typeof customChargeSchema>
