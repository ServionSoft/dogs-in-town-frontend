import { apiGet } from "@/lib/api/http"
import type { SavedCard } from "@/lib/api/card-payments"
import type { StaffExtraOption } from "@/lib/api/staff-bookings"
import type { BookingSource, BookingStatus, Dog, Id, IsoDateTime } from "@/lib/types"

export type StaffBookingDetail = {
  id: Id
  reference: string
  status: BookingStatus
  source: BookingSource
  startAt: IsoDateTime
  endAt: IsoDateTime
  categoryName: string
  variantName: string
  client: { name: string; email: string; phone: string }
  dog: {
    name: string
    breed: string
    weightKg: number
    weightBand: string | null
    photoUrl: string | null
    haircutNotes: string
    flags: { type: Dog["flags"][number]["type"]; label: string }[]
  } | null
  attendeesLabel: string | null
  answers: { label: string; value: string }[]
  lines: { label: string; cents: number }[]
  payments: {
    id: Id
    type: string
    status: "succeeded" | "failed" | "requires_action" | "pending" | "refunded"
    amountCents: number
    createdAt: IsoDateTime
    failureReason: string | null
    note: string | null
  }[]
  paidCents: number
  outstandingCents: number
  card: { brand: SavedCard["brand"]; last4: string } | null
  savedCards: SavedCard[]
  extraOptions: StaffExtraOption[]
  nextStatus: BookingStatus | null
  extraChargeFlagged: boolean
  haircutPhotoUrl: string | null
  haircutPhotoName: string | null
}

export function getStaffBooking(bookingId: Id) {
  return apiGet<StaffBookingDetail>(`/api/v1/staff/bookings/${bookingId}`)
}
