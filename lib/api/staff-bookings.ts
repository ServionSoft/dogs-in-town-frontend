import { apiGet, apiSend } from "@/lib/api/http"
import { toSydneyDate } from "@/lib/format"
import type { Capability } from "@/lib/permissions"
import type { Booking, BookingSource, BookingStatus, Id, IsoDate, IsoDateTime, ServiceCategory } from "@/lib/types"

export type StaffBookingRow = {
  id: Id
  reference: string
  startAt: IsoDateTime
  endAt: IsoDateTime
  status: BookingStatus
  source: BookingSource
  dogName: string
  clientName: string
  categoryId: Id
  categoryName: string
  outstandingCents: number
}

export type StaffRequest = StaffBookingRow & {
  weightLabel: string | null
  answers: { label: string; value: string }[]
}

export type StaffToday = {
  date: IsoDate
  siteName: string
  arrivals: StaffBookingRow[]
  onSite: StaffBookingRow[]
  departures: StaffBookingRow[]
  requests: StaffBookingRow[]
  unpaid: StaffBookingRow[]
  capacity: {
    total: number
    booked: number
    remaining: number
    onSite: number
    status: "available" | "nearly_full" | "full" | "unknown"
  }
}

export type StaffExtraOption = {
  id: string
  label: string
  priceCents: number
  fromPrice: boolean
}

const CHECK_IN_NEXT: Partial<Record<BookingStatus, BookingStatus>> = {
  confirmed: "checked_in",
  checked_in: "ready_for_pickup",
  ready_for_pickup: "completed",
}

export function answersOf(booking: Booking) {
  return Object.entries(booking.formAnswers)
    .filter(([, value]) => value.trim() !== "")
    .map(([label, value]) => ({ label, value }))
}

export function extrasAreOpen(status: BookingStatus) {
  return ["requested", "confirmed", "checked_in", "ready_for_pickup"].includes(status)
}

export function nextStaffStatus(status: BookingStatus) {
  return CHECK_IN_NEXT[status] ?? null
}

export function extraOptions() {
  return [] as StaffExtraOption[]
}

export function openStaffBooking(_capability: Capability, bookingId: Id) {
  return { bookingId }
}

export async function getStaffToday(date: string) {
  const today = await apiGet<Omit<StaffToday, "unpaid"> & { unpaid?: StaffBookingRow[] }>(
    `/api/v1/staff/today?date=${date}`
  )
  return { ...today, unpaid: today.unpaid ?? [] }
}

export function listStaffRequests() {
  return apiGet<StaffRequest[]>("/api/v1/staff/requests")
}

export async function listStaffBookings(input: { from: string; to: string; categoryId?: string; siteId?: string }) {
  const items: StaffBookingRow[] = []
  let page = 1
  let total = 0
  do {
    const params = new URLSearchParams({ page: String(page), pageSize: "50", from: input.from, to: input.to })
    if (input.siteId) params.set("siteId", input.siteId)
    if (input.categoryId) params.set("categoryId", input.categoryId)
    const result = await apiGet<{ items: StaffBookingRow[]; total: number }>(`/api/v1/bookings?${params.toString()}`)
    items.push(...result.items)
    total = result.total
    page += 1
  } while (items.length < total)
  return items.filter((booking) => {
    const day = toSydneyDate(booking.startAt)
    if (day < input.from || day > input.to) return false
    return !input.categoryId || booking.categoryId === input.categoryId
  })
}

export type StaffActionResult = {
  id: Id
  status: BookingStatus
  notified?: boolean
  emailStatus?: string
  walletRestoredCents?: number
  depositKept?: boolean
}

export function confirmStaffBooking(bookingId: Id) {
  return apiSend<StaffActionResult>(`/api/v1/staff/bookings/${bookingId}/confirm`, "POST")
}

export function declineStaffBooking(bookingId: Id) {
  return apiSend<StaffActionResult>(`/api/v1/staff/bookings/${bookingId}/decline`, "POST")
}

export function advanceStaffBooking(bookingId: Id) {
  return apiSend<{ id: Id; status: BookingStatus }>(`/api/v1/staff/bookings/${bookingId}/advance`, "POST")
}

export function addStaffExtra(bookingId: Id, extraId: string) {
  return apiSend<{ id: Id; outstandingCents?: number }>(`/api/v1/staff/bookings/${bookingId}/extras`, "POST", { extraId })
}

export type { ServiceCategory }
