import { z } from "zod"

const mobile = z
  .string()
  .trim()
  .transform((value) => value.replace(/\s+/g, ""))
  .pipe(z.string().regex(/^(?:\+?61|0)4\d{8}$/, "Enter an Australian mobile number."))

const name = (label: string) => z.string().trim().min(1, `Enter your ${label}.`).max(60, `${label} is too long.`)

const password = z.string().min(8, "Use at least 8 characters.").max(128, "Use at most 128 characters.")

export const profileSchema = z.object({
  firstName: name("first name"),
  lastName: name("last name"),
  phone: mobile,
  line1: z.string().trim().min(3, "Enter your street address.").max(80, "Address is too long."),
  suburb: z.string().trim().min(2, "Enter your suburb.").max(40, "Suburb is too long."),
  postcode: z.string().trim().regex(/^\d{4}$/, "Enter a 4-digit postcode."),
  homeSiteId: z.string().trim().min(1, "Choose your usual location."),
  emergencyName: name("emergency contact"),
  emergencyPhone: mobile,
  marketingConsent: z.boolean(),
})

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    password,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords don't match.",
    path: ["confirmPassword"],
  })

export const giftCardCodeSchema = z.object({
  code: z.string().trim().min(4, "Enter the gift card code.").max(40, "That code is too long."),
})

export const membershipPlanSchema = z.object({
  planId: z.string().trim().min(1, "Choose a plan."),
})

export const pauseRequestSchema = z
  .object({
    from: z.iso.date("Choose a start date."),
    to: z.iso.date("Choose an end date."),
    reason: z.string().trim().min(5, "Tell us a little more.").max(300, "Keep this under 300 characters."),
    proofFileName: z.string().trim().min(1, "Attach proof, such as a vet letter or itinerary.").max(120),
    proofFileId: z.string().uuid().optional(),
  })
  .refine((value) => value.to >= value.from, { message: "The end date is before the start date.", path: ["to"] })

export const rescheduleSchema = z.object({
  startAt: z.string().min(1, "Choose a time."),
})

export type ProfileInput = z.input<typeof profileSchema>
export type ProfileValues = z.output<typeof profileSchema>
export type ChangePasswordInput = z.input<typeof changePasswordSchema>
export type GiftCardCodeInput = z.input<typeof giftCardCodeSchema>
export type PauseRequestInput = z.input<typeof pauseRequestSchema>
export type PauseRequestValues = z.output<typeof pauseRequestSchema>
