import { apiGet, apiSend } from "@/lib/api/http"
import type { Id, TripStatus } from "@/lib/types"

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
  pickupWindow: string | null
  dropoffWindow: string | null
  pickup: RunStop[]
  dropoff: RunStop[]
}

export function getTransportRun(date: string) {
  return apiGet<TransportRun>(`/api/v1/staff/transport?date=${date}`)
}

export function setTripStatus(input: { bookingId: Id; leg: "pickup" | "dropoff"; status: TripStatus }) {
  return apiSend<typeof input>("/api/v1/staff/transport/status", "POST", input)
}
