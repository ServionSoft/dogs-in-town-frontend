import { apiSend } from "@/lib/api/http"
import type { BookingDraft } from "@/lib/booking/draft"
import type { BookingQuote } from "@/lib/booking/quote"
import type { Client, Id, IsoDate, IsoDateTime, ServiceCategory, ServiceVariant, Site } from "@/lib/types"

export type SlotAvailability = { time: string; startAt: IsoDateTime; remaining: number; available: boolean }

export type DayAvailability = {
  date: IsoDate
  closedReason: string | null
  slots: SlotAvailability[]
}

export type AvailabilityQuery = {
  categoryId: Id
  variantId: Id | null
  siteId: Id
  dogCount: number
  dates: IsoDate[]
  ignoreBookingIds?: Id[]
}

export type BookingSites = {
  sites: Site[]
  homeSiteId: Id | null
  transportUnavailableFor: string | null
}

export function getBookingSites(query: { categoryId: Id; variantId: Id | null }) {
  return apiSend<BookingSites>("/api/v1/bookings/sites", "POST", query)
}

export function getAvailability(query: AvailabilityQuery) {
  return apiSend<DayAvailability[]>("/api/v1/bookings/availability", "POST", query)
}

export function quoteDraft(draft: BookingDraft) {
  return apiSend<BookingQuote | null>("/api/v1/bookings/quote", "POST", { draft })
}

export function transportZoneFor(_db: unknown, _siteId: Id, _client: Client) {
  return undefined
}

export function bookingSitesFor(
  _db: unknown,
  _category: ServiceCategory,
  _variant: ServiceVariant | null,
  _client?: Client
) {
  return [] as Site[]
}

export function findService() {
  throw new Error("Service lookup now happens on the server.")
}

export function currentClient() {
  throw new Error("Client lookup now happens on the server.")
}

export function computeAvailability() {
  return [] as DayAvailability[]
}
