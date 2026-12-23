import { apiSend } from "@/lib/api/http"
import type { BookingDraft } from "@/lib/booking/draft"
import type { Id } from "@/lib/types"
import type { CardChoice } from "@/lib/api/card-payments"
import type { CheckoutChoice } from "@/lib/api/checkout"

export type { CardChoice } from "@/lib/api/card-payments"

export type PaymentInput = CheckoutChoice & { card: CardChoice | null }

export type CreateBookingResult =
  | { outcome: "completed"; groupId: Id }
  | { outcome: "requires_action"; challengeId: string }
  | { outcome: "pending_integration"; groupId: Id; message: string }
  | { outcome: "requires_checkout"; groupId: Id; checkoutUrl: string }

export async function createBooking(draft: BookingDraft, input: PaymentInput) {
  return apiSend<CreateBookingResult>("/api/v1/bookings", "POST", { draft, ...input })
}

export async function completeAuthentication(_challengeId: string, _approved: boolean): Promise<CreateBookingResult> {
  throw new Error("Card authentication stays pending until Stripe is connected.")
}
