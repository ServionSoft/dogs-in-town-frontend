import type { Id, PaymentMethod } from "@/lib/types"

export type CardChoice =
  | { kind: "saved"; paymentMethodId: Id }
  | { kind: "hosted"; token: string; save: boolean }
  | { kind: "checkout"; save: boolean }

export type SavedCard = { id: Id; brand: PaymentMethod["brand"]; last4: string; expMonth: number; expYear: number }

export const AUTHENTICATION_FAILED_MESSAGE = "Your bank couldn't verify this payment. Try again or use another card."
