import { ApiError } from "@/lib/api/client"
import type { CardChoice } from "@/lib/api/card-payments"
import { apiSend } from "@/lib/api/http"
import type { Id } from "@/lib/types"

export type StaffChargeResult =
  | { outcome: "completed"; outstandingCents: number }
  | { outcome: "requires_action"; challengeId: string; amountCents: number }
  | { outcome: "requires_checkout"; checkoutUrl: string; outstandingCents: number }

export async function chargeStaffBalance(bookingId: Id, cardChoice: CardChoice): Promise<StaffChargeResult> {
  const result = await apiSend<StaffChargeResult>(`/api/v1/pay/staff/bookings/${bookingId}/charge`, "POST", {
    paymentMethodId: cardChoice.kind === "saved" ? cardChoice.paymentMethodId : undefined,
  })
  if (result.outcome === "requires_checkout") {
    window.location.assign(result.checkoutUrl)
  }
  return result
}

export function completeStaffCharge(_challengeId: string, _approved: boolean): Promise<StaffChargeResult> {
  throw new ApiError("INTEGRATION_PENDING", "Card authentication is completed on Stripe Checkout.")
}

export function requestChargeApproval(bookingId: Id) {
  return apiSend<{ id: Id }>(`/api/v1/pay/staff/bookings/${bookingId}/charge-approval`, "POST")
}

export function sendStaffPaymentLink(bookingId: Id) {
  return apiSend<{ path: string; notified?: boolean; emailStatus?: string }>(`/api/v1/pay/staff/bookings/${bookingId}/link`, "POST")
}
