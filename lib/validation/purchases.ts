import { z } from "zod"

const id = z.string().trim().min(1)
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."))
const name = z.string().trim().min(2, "Enter a name.").max(80, "Name is too long.")
const accepted = z.boolean().refine((value) => value, "Please tick to continue.")

export const GIFT_MESSAGE_MAX = 200

export const packagePurchaseSchema = z.object({
  productId: id,
  dogIds: z.array(id).min(1, "Choose your dogs.").max(2),
  acceptFinalSale: accepted,
  /** Package coupon code; checked again on the server when paying. */
  couponCode: z.string().trim().max(30).optional(),
})

export const membershipPurchaseSchema = z.object({
  planId: id,
  dogId: z.string().trim().min(1, "Choose a dog."),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a start date."),
  acceptTerms: accepted,
})

export const giftCardPurchaseSchema = z.object({
  productId: id,
  recipientName: name,
  recipientEmail: email,
  message: z.string().trim().max(GIFT_MESSAGE_MAX, `Keep the message under ${GIFT_MESSAGE_MAX} characters.`),
  purchaserName: name,
  purchaserEmail: email,
})

export type PackagePurchaseInput = z.input<typeof packagePurchaseSchema>
export type MembershipPurchaseInput = z.input<typeof membershipPurchaseSchema>
export type GiftCardPurchaseInput = z.input<typeof giftCardPurchaseSchema>
export type GiftCardPurchaseValues = z.output<typeof giftCardPurchaseSchema>
