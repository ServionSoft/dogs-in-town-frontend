import { z } from "zod"

import { todaySydney } from "@/lib/format"

export const dogSchema = z.object({
  name: z.string().trim().min(1, "Enter your dog's name.").max(40, "Name is too long."),
  breed: z.string().trim().min(1, "Enter the breed, or 'Mixed'.").max(60, "Breed is too long."),
  sex: z.enum(["male", "female"], "Choose male or female."),
  weightKg: z
    .string()
    .trim()
    .regex(/^\d{1,3}(\.\d)?$/, "Enter the weight in kg, e.g. 12.5.")
    .transform(Number)
    .pipe(z.number().min(0.5, "Weight looks too low.").max(100, "Weight looks too high.")),
  birthDate: z.iso
    .date("Enter a valid date of birth.")
    .refine((value) => value <= todaySydney(), "Date of birth can't be in the future."),
  desexed: z.boolean(),
})

const notes = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`)

/** Landline or mobile; vet numbers in the demo data are landlines. Empty is allowed. */
const phone = z
  .string()
  .trim()
  .max(20, "Phone number is too long.")
  .refine((value) => value === "" || /^[0-9+() -]{8,20}$/.test(value), "Enter a phone number.")

export const dogProfileSchema = dogSchema.extend({
  medications: notes(500),
  fleaTreatment: notes(120),
  vetClinic: notes(80),
  vetPhone: phone,
  haircutNotes: notes(500),
  /** A blob: preview URL for this session. The mock does not store image bytes. */
  photoUrl: z.string().trim().max(2048).nullable(),
})

export type DogInput = z.input<typeof dogSchema>
export type DogValues = z.output<typeof dogSchema>
export type DogProfileInput = z.input<typeof dogProfileSchema>
export type DogProfileValues = z.output<typeof dogProfileSchema>
