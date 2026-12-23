import { apiGet, apiRequest, apiSend } from "@/lib/api/http"
import type { StaffExtraOption } from "@/lib/api/staff-bookings"
import type { BookingStatus, Id } from "@/lib/types"

export type GroomRow = {
  id: Id
  reference: string
  startAt: string
  dogName: string
  clientName: string
  categoryId: Id
  categoryName: string
  status: BookingStatus
  weightLabel: string | null
}

export type GroomDay = { date: string; groups: { categoryName: string; rows: GroomRow[] }[] }

export type GroomJob = {
  id: Id
  reference: string
  startAt: string
  status: BookingStatus
  categoryName: string
  groomNotes: string
  haircutPhotoUrl: string | null
  haircutPhotoName: string | null
  extraChargeFlagged: boolean
  clientName: string
  dog: {
    id: Id
    name: string
    breed: string
    weightKg: number
    weightBand: string | null
    photoUrl: string | null
    haircutNotes: string
    flags: { type: string; label: string }[]
  } | null
  previousCuts: { id: Id; startAt: string; categoryName: string; notes: string; photoUrl: string | null }[]
  extraOptions: StaffExtraOption[]
  canMarkReady: boolean
}

export function getGroomingDay(date: string) {
  return apiGet<GroomDay>(`/api/v1/staff/grooming?date=${date}`)
}

export function getGroomJob(bookingId: Id) {
  return apiGet<GroomJob>(`/api/v1/staff/grooming/${bookingId}`)
}

export function saveGroomNotes(bookingId: Id, notes: string) {
  return apiSend<{ id: Id }>(`/api/v1/staff/grooming/${bookingId}/notes`, "POST", { notes })
}

export async function saveHaircutPhoto(bookingId: Id, input: { fileName: string; previewUrl: string; file?: File }) {
  if (!input.file) throw new Error("Choose a photo to upload.")
  const body = new FormData()
  body.set("file", input.file)
  return apiRequest<{ id: Id }>(`/api/v1/files/grooming/${bookingId}/photo`, { method: "POST", body })
}

export function clearHaircutPhoto(bookingId: Id) {
  return apiSend<{ id: Id }>(`/api/v1/staff/grooming/${bookingId}/photo`, "DELETE")
}

export function setExtraChargeFlag(bookingId: Id, flagged: boolean) {
  return apiSend<{ id: Id; extraChargeFlagged: boolean }>(`/api/v1/staff/grooming/${bookingId}/flag`, "POST", { flagged })
}

export function markGroomReady(bookingId: Id) {
  return apiSend<{ id: Id; status: BookingStatus }>(`/api/v1/staff/grooming/${bookingId}/ready`, "POST")
}
