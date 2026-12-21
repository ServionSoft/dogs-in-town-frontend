import { z } from "zod"

/** Demo reason codes for credits, adjustments and refunds. Admin configuration is a later milestone. */
export const ADJUSTMENT_REASONS = [
  { id: "goodwill", label: "Goodwill" },
  { id: "service_issue", label: "Service issue" },
  { id: "duplicate_charge", label: "Duplicate charge" },
  { id: "medical", label: "Medical / vet" },
  { id: "other", label: "Other" },
] as const

const reasonCode = z.enum(ADJUSTMENT_REASONS.map((reason) => reason.id))

const note = z.string().trim().min(5, "Add a short reason.").max(300, "That reason is too long.")

const dollars = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "Enter an amount in dollars.")
  .transform((value) => Math.round(Number(value) * 100))
  .refine((cents) => cents > 0, "Enter an amount greater than zero.")

export const creditSchema = z.object({
  clientId: z.string().trim().min(1),
  amount: dollars,
  reasonCode,
  note,
})

export const adjustmentSchema = creditSchema.extend({
  direction: z.enum(["credit", "debit"]),
})

export const refundSchema = z.object({
  paymentId: z.string().trim().min(1),
  reasonCode,
  note,
})

export const groomNotesSchema = z.object({
  notes: z.string().max(2000, "Notes are too long."),
})

export const haircutPhotoSchema = z.object({
  fileName: z.string().trim().min(1, "Choose a photo.").max(180),
  previewUrl: z.string().trim().min(1).max(2048),
})

export const introStatusSchema = z.object({
  introStatus: z.enum(["not_booked", "booked", "passed", "not_suitable"]),
})

export const dogFlagSchema = z.object({
  type: z.enum(["behaviour", "medical"]),
  label: z.string().trim().min(2, "Name the flag.").max(60, "That flag name is too long."),
})

export const extensionSchema = z.object({
  expiresOn: z.iso.date(),
})

export const behalfReasonSchema = z.object({
  reason: note,
})

export type CreditInput = z.input<typeof creditSchema>
export type AdjustmentInput = z.input<typeof adjustmentSchema>
export type RefundInput = z.input<typeof refundSchema>

export function adjustmentReasonLabel(id: string) {
  return ADJUSTMENT_REASONS.find((reason) => reason.id === id)?.label ?? id
}
