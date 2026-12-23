import { apiSend } from "@/lib/api/http"
import type { Id } from "@/lib/types"

export function cancelMyBooking(bookingId: Id) {
  return apiSend<{ id: Id; reference: string }>(`/api/v1/bookings/${bookingId}/cancel`, "POST")
}

export function rescheduleMyBooking(bookingId: Id, startAt: string) {
  return apiSend<{ id: Id; startAt: string }>(`/api/v1/bookings/${bookingId}/reschedule`, "POST", { startAt })
}
