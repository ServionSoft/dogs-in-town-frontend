import { ApiError } from "@/lib/api/client"
import type { CardChoice } from "@/lib/api/card-payments"
import { apiSend } from "@/lib/api/http"
import type { Id } from "@/lib/types"

async function pending(): Promise<never> {
  throw new ApiError(
    "INTEGRATION_PENDING",
    "Card charges stay pending until Stripe is connected. No payment has been taken."
  )
}

export type StaffChargeResult =
  | { outcome: "completed"; outstandingCents: number }
  | { outcome: "requires_action"; challengeId: string; amountCents: number }

export function chargeStaffBalance(_bookingId: Id, _cardChoice: CardChoice): Promise<StaffChargeResult> {
  return pending()
}

export function completeStaffCharge(_challengeId: string, _approved: boolean): Promise<StaffChargeResult> {
  return pending()
}

export function requestChargeApproval(_bookingId: Id): Promise<{ id: Id }> {
  return pending()
}

export function sendStaffPaymentLink(bookingId: Id) {
  return apiSend<{ path: string }>(`/api/v1/pay/staff/bookings/${bookingId}/link`, "POST")
}
