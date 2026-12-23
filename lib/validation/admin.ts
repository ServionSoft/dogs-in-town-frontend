import { z } from "zod"

const dollars = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "Enter an amount in dollars.")
  .transform((value) => Math.round(Number(value) * 100))
  .refine((cents) => cents > 0, "Enter an amount greater than zero.")

export const siteSchema = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(60),
  address: z.string().trim().min(3, "Enter an address.").max(120),
  suburb: z.string().trim().min(2).max(60),
  postcode: z.string().trim().regex(/^\d{4}$/, "Enter a 4-digit postcode."),
  openingHours: z.string().trim().min(3, "Enter the opening hours.").max(200),
  categoryIds: z.array(z.string()).min(1, "Choose at least one service."),
  isTransportHub: z.boolean(),
  acuityCalendarId: z.string().trim().max(80),
  dayCapacity: z.number().int().min(1, "Enter a daily capacity of at least 1.").max(500),
})

export const categoryContentSchema = z.object({
  name: z.string().trim().min(2).max(80),
  shortDescription: z.string().trim().min(2).max(280),
  detailsText: z
    .string()
    .max(4000)
    .transform((value) =>
      value
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
    ),
  sortOrder: z.number().int().min(0).max(99),
  visible: z.boolean(),
  imageUrl: z
    .string()
    .trim()
    .max(400_000)
    .refine(
      (value) => value === "" || /^https?:\/\/\S+$/.test(value) || value.startsWith("data:image/"),
      "Use an image file or an http(s) URL."
    ),
})

export const categoryCommercialSchema = z.object({
  flow: z.enum(["instant", "request"]),
  paymentMode: z.enum(["full", "deposit"]),
  deposit: z.string().trim(),
  depositBasis: z.enum(["per_dog", "per_dog_per_night"]).nullable(),
  calendarName: z.string().trim().min(2, "Enter the Acuity calendar name.").max(80),
  rulesText: z.string().max(2000),
  minNoticeDays: z.number().int().min(0).max(60),
  minWeightKg: z.number().min(0).max(80).nullable(),
  newClientsOnly: z.boolean(),
  requiresIntro: z.boolean(),
})

export const variantSchema = z.object({
  price: dollars,
  durationMinutes: z.number().int().min(15).max(2880),
  acuityAppointmentTypeId: z.string().trim().min(1, "Enter the Acuity appointment type id.").max(80),
  isFromPrice: z.boolean(),
  dogCount: z.union([z.literal(1), z.literal(2)]),
})

export const weightBandSchema = z.object({
  label: z.string().trim().min(1).max(40),
  minKg: z.number().min(0).max(80),
  maxKg: z.number().min(0).max(80).nullable(),
})

export const addOnSchema = z.object({
  name: z.string().trim().min(2).max(80),
  price: dollars,
  isFromPrice: z.boolean(),
  paymentTiming: z.enum(["at_booking", "in_store"]),
  categoryIds: z.array(z.string()),
})

export const packageSchema = z.object({
  name: z.string().trim().min(2).max(80),
  visits: z.union([z.literal(5), z.literal(10)]),
  validityMonths: z.number().int().min(1).max(36),
  price: dollars,
  dogCount: z.union([z.literal(1), z.literal(2)]),
  includesTransport: z.boolean(),
  includesAdventure: z.boolean(),
  dayType: z.enum(["full", "half", "adventure_only"]),
  categoryIds: z.array(z.string()),
  /** Shop group on the Packages page; null lists it under "More packages". */
  packageCategoryId: z.string().nullable(),
})

export const membershipSchema = z.object({
  weeklyPrice: dollars,
  visitsPerWeek: z.number().int().min(1).max(7),
  setupFee: dollars,
})

export const giftCardSchema = z.object({
  amount: dollars,
})

export const questionSchema = z.object({
  label: z.string().trim().min(2).max(120),
  kind: z.enum(["text", "textarea", "select", "photo"]),
  required: z.boolean(),
  optionsText: z.string().max(500),
  description: z.string().trim().max(240),
  perBooking: z.boolean(),
  hidden: z.boolean(),
})

export const termsSchema = z.object({
  paragraphsText: z.string().trim().min(10, "Add the terms.").max(4000),
})

export const publishTermsSchema = termsSchema.extend({
  version: z.string().trim().min(3, "Enter a version.").max(40),
})

export const rulesSchema = z.object({
  memberDiscountPercent: z.number().int().min(0).max(100),
  longWeekendSurchargePercent: z.number().int().min(0).max(100),
  longWeekendDatesText: z.string().max(2000),
  groomingSeniorAge: z.number().int().min(1).max(25),
  groomingEntireMaleKg: z.number().int().min(1).max(80),
  lapsedText: z.string().max(2000),
  chargeLimitText: z.string().max(20),
})

export const zoneSchema = z.object({
  name: z.string().trim().min(2).max(80),
  suburbsText: z.string().trim().min(2, "Enter at least one suburb or postcode.").max(2000),
  pickupWindow: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((value) => (value && value.length >= 3 ? value : undefined)),
  dropoffWindow: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((value) => (value && value.length >= 3 ? value : undefined)),
})

export const staffSchema = z.object({
  role: z.enum(["front_desk", "groomer", "driver", "manager", "admin"]),
  siteIds: z.array(z.string()).min(1, "Choose at least one site."),
  active: z.boolean(),
})

export const inviteSchema = staffSchema.extend({
  name: z.string().trim().min(2).max(80),
  email: z.email("Enter a valid email."),
})

export type SiteInput = z.input<typeof siteSchema>
export type CategoryContentInput = z.input<typeof categoryContentSchema>
export type CategoryCommercialInput = z.input<typeof categoryCommercialSchema>
export type VariantInput = z.input<typeof variantSchema>
export type WeightBandInput = z.input<typeof weightBandSchema>
export type AddOnInput = z.input<typeof addOnSchema>
export type PackageInput = z.input<typeof packageSchema>
export type MembershipInput = z.input<typeof membershipSchema>
export type GiftCardInput = z.input<typeof giftCardSchema>
export type QuestionInput = z.input<typeof questionSchema>
export type TermsInput = z.input<typeof termsSchema>
export type PublishTermsInput = z.input<typeof publishTermsSchema>
export type RulesInput = z.input<typeof rulesSchema>
export type ZoneInput = z.input<typeof zoneSchema>
export type StaffInput = z.input<typeof staffSchema>
export type InviteInput = z.input<typeof inviteSchema>
