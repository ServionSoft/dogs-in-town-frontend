import { apiGet } from "@/lib/api/http"
import type {
  Booking,
  BookingSource,
  BookingStatus,
  Client,
  Dog,
  Id,
  IsoDate,
  Paginated,
  Payment,
  PaymentMethod,
  PurchaseFlow,
  ServiceCategory,
  ServiceLine,
  ServiceVariant,
} from "@/lib/types"

export type BookingSummary = {
  id: Id
  reference: string
  groupId: Id
  status: BookingStatus
  source: BookingSource
  startAt: string
  endAt: string
  nights: number
  siteId: Id
  siteName: string
  categoryId: Id
  categoryName: string
  serviceLine: ServiceLine
  flow: PurchaseFlow
  variantName: string
  clientId: Id
  clientName: string
  dogId: Id | null
  dogName: string
  attendees: number
  totalCents: number
  depositCents: number
  paidCents: number
  outstandingCents: number
  hasTransport: boolean
  isPassRedemption: boolean
  hasCardOnFile: boolean
  dogFlagCount: number
}

export type BookingDetail = {
  summary: BookingSummary
  booking: Booking
  client: Client
  dog: Dog | null
  category: ServiceCategory
  variant: ServiceVariant
  payments: Payment[]
  paymentMethod: PaymentMethod | null
  groupBookings: BookingSummary[]
}

const ACTIVE_STATUSES = new Set<BookingStatus>(["confirmed", "checked_in", "ready_for_pickup"])

export type BookingListView = "upcoming" | "past" | "requests"

export function bookingListView(booking: Pick<Booking, "status" | "endAt">, now = new Date().toISOString()): BookingListView {
  if (booking.status === "requested") return "requests"
  if (ACTIVE_STATUSES.has(booking.status) && booking.endAt >= now) return "upcoming"
  return "past"
}

export type BookingFilters = {
  clientId?: Id
  siteId?: Id
  from?: IsoDate
  to?: IsoDate
  statuses?: BookingStatus[]
  serviceLines?: ServiceLine[]
  categoryIds?: Id[]
  withTransport?: boolean
  search?: string
  sort?: "asc" | "desc"
  page?: number
  pageSize?: number
}

export function listBookings(filters: BookingFilters = {}) {
  const params = new URLSearchParams()
  if (filters.siteId) params.set("siteId", filters.siteId)
  if (filters.page) params.set("page", String(filters.page))
  if (filters.pageSize) params.set("pageSize", String(filters.pageSize))
  const query = params.toString()
  return apiGet<Paginated<BookingSummary>>(`/api/v1/bookings${query ? `?${query}` : ""}`)
}

export function listMyBookings(view: BookingListView, page = 1) {
  return apiGet<Paginated<BookingSummary>>(`/api/v1/bookings/mine?view=${view}&page=${page}`)
}

export async function listClientBookings(clientId: Id, filters: BookingFilters = {}) {
  const result = await listBookings({ ...filters, pageSize: filters.pageSize ?? 25 })
  return { ...result, items: result.items.filter((item) => item.clientId === clientId) }
}

export type BookingResult = {
  groupId: Id
  status: BookingStatus
  flow: PurchaseFlow
  isRecurring: boolean
  categoryName: string
  siteName: string
  siteAddress: string
  bookings: BookingSummary[]
  paidNowCents: number
  dueInStoreCents: number
}

export function getBookingResult(groupId: Id) {
  return apiGet<BookingResult>(`/api/v1/bookings/groups/${groupId}`)
}

export function getBookingDetail(bookingId: Id) {
  return apiGet<BookingDetail>(`/api/v1/bookings/${bookingId}`)
}
