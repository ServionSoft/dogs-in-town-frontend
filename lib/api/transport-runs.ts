import { forbidden, parseInput, request } from "@/lib/api/client"
import { assertSiteAccess, requireCapability } from "@/lib/api/guards"
import { toSydneyDate } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import type { Booking, Id, TripStatus } from "@/lib/types"
import { z } from "zod"
import { staffDaySchema } from "@/lib/validation/staff"

export type RunStop = {
  bookingId: Id
  reference: string
  time: string
  dogName: string
  clientName: string
  phone: string
  address: string
  notes: string
  leg: "pickup" | "dropoff"
  status: TripStatus
}

export type TransportRun = {
  date: string
  areaName: string
  pickup: RunStop[]
  dropoff: RunStop[]
}

function onDate(booking: Booking, date: string, leg: "pickup" | "dropoff") {
  if (!booking.transportLegs.includes(leg)) return false
  if (booking.status === "cancelled" || booking.status === "no_show") return false
  if (leg === "pickup") return toSydneyDate(booking.startAt) === date
  const end = toSydneyDate(booking.endAt)
  return booking.nights === 0 ? toSydneyDate(booking.startAt) === date : end === date
}

export function getTransportRun(date: string) {
  return request((): TransportRun => {
    const session = requireCapability("transport.view")
    if (!session.activeSiteId) forbidden()
    assertSiteAccess(session, session.activeSiteId)
    const { date: day } = parseInput(staffDaySchema, { date })
    const db = getDb()
    const siteId = session.activeSiteId
    const zone = db.transportZones.find((candidate) => candidate.hubSiteId === siteId)
    const stops = (leg: "pickup" | "dropoff"): RunStop[] =>
      db.bookings
        .filter((booking) => booking.siteId === siteId && onDate(booking, day, leg))
        .sort((a, b) => a.startAt.localeCompare(b.startAt))
        .map((booking) => {
          const client = db.clients.find((candidate) => candidate.id === booking.clientId)
          const dog = booking.dogId ? db.dogs.find((candidate) => candidate.id === booking.dogId) : undefined
          return {
            bookingId: booking.id,
            reference: booking.reference,
            time: leg === "dropoff" ? booking.endAt : booking.startAt,
            dogName: dog?.name ?? "Dog",
            clientName: client ? `${client.firstName} ${client.lastName}` : "Client",
            phone: client?.phone ?? "",
            address: client ? `${client.address.line1}, ${client.address.suburb} ${client.address.postcode}` : "",
            notes: client?.notes?.trim() || "No instructions.",
            leg,
            status: db.transportProgress[`${booking.id}:${leg}`] ?? "pending_pickup",
          }
        })
    return {
      date: day,
      areaName: zone?.name ?? "No Doggy Bus run from this site",
      pickup: zone ? stops("pickup") : [],
      dropoff: zone ? stops("dropoff") : [],
    }
  })
}

const tripStatusSchema = z.object({
  bookingId: z.string().min(1),
  leg: z.enum(["pickup", "dropoff"]),
  status: z.enum(["pending_pickup", "picked_up", "en_route", "dropped_off", "completed"]),
})

export function setTripStatus(input: { bookingId: Id; leg: "pickup" | "dropoff"; status: TripStatus }) {
  return request(() => {
    const session = requireCapability("transport.view")
    if (!session.activeSiteId) forbidden()
    assertSiteAccess(session, session.activeSiteId)
    const data = parseInput(tripStatusSchema, input)
    const booking = getDb().bookings.find((candidate) => candidate.id === data.bookingId)
    if (!booking || booking.siteId !== session.activeSiteId) forbidden()
    getDb().transportProgress[`${data.bookingId}:${data.leg}`] = data.status
    return { bookingId: data.bookingId, leg: data.leg, status: data.status }
  })
}
