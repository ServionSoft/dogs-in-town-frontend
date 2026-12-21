import { ApiError, forbidden, notFound, parseInput, request } from "@/lib/api/client"
import { assertSiteAccess, requireCapability } from "@/lib/api/guards"
import { extraOptions, type StaffExtraOption } from "@/lib/api/staff-bookings"
import { bandForWeight } from "@/lib/booking-math"
import { toSydneyDate } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import type { Booking, BookingStatus, Id } from "@/lib/types"
import { groomNotesSchema, haircutPhotoSchema } from "@/lib/validation/staff-ops"
import { staffDaySchema } from "@/lib/validation/staff"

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

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

function siteBookings() {
  const session = requireCapability("grooming.view")
  if (!session.activeSiteId) forbidden()
  assertSiteAccess(session, session.activeSiteId)
  const db = getDb()
  const categories = db.categories.filter((category) => category.serviceLine === "grooming")
  return { session, db, siteId: session.activeSiteId, categories }
}

function openGroom(bookingId: Id) {
  const { db, siteId } = siteBookings()
  const booking = db.bookings.find((candidate) => candidate.id === bookingId)
  if (!booking || booking.siteId !== siteId) notFound("Grooming job")
  const category = db.categories.find((candidate) => candidate.id === booking.categoryId)
  if (!category || category.serviceLine !== "grooming") notFound("Grooming job")
  return { db, booking, category }
}

export function getGroomingDay(date: string) {
  return request((): GroomDay => {
    const { date: day } = parseInput(staffDaySchema, { date })
    const { db, siteId, categories } = siteBookings()
    const categoryIds = new Set(categories.map((category) => category.id))
    const rows = db.bookings
      .filter(
        (booking) =>
          booking.siteId === siteId &&
          categoryIds.has(booking.categoryId) &&
          toSydneyDate(booking.startAt) === day &&
          booking.status !== "cancelled"
      )
      .sort((a, b) => a.startAt.localeCompare(b.startAt))
    const groups = categories
      .map((category) => ({
        categoryName: category.name,
        rows: rows.filter((booking) => booking.categoryId === category.id).map((booking) => toRow(db, booking, category.name)),
      }))
      .filter((group) => group.rows.length > 0)
    return { date: day, groups }
  })
}

function toRow(db: ReturnType<typeof getDb>, booking: Booking, categoryName: string): GroomRow {
  const client = db.clients.find((candidate) => candidate.id === booking.clientId)
  const dog = booking.dogId ? db.dogs.find((candidate) => candidate.id === booking.dogId) : undefined
  const category = db.categories.find((candidate) => candidate.id === booking.categoryId)
  const weightLabel =
    dog && category && category.weightBands.length > 0
      ? `${bandForWeight(category.weightBands, dog.weightKg).label} · ${dog.weightKg} kg`
      : dog
        ? `${dog.weightKg} kg`
        : null
  return {
    id: booking.id,
    reference: booking.reference,
    startAt: booking.startAt,
    dogName: dog?.name ?? "Dog",
    clientName: client ? `${client.firstName} ${client.lastName}` : "Client",
    categoryId: booking.categoryId,
    categoryName,
    status: booking.status,
    weightLabel,
  }
}

export function getGroomJob(bookingId: Id) {
  return request((): GroomJob => {
    const { db, booking, category } = openGroom(bookingId)
    const client = db.clients.find((candidate) => candidate.id === booking.clientId)
    const dog = booking.dogId ? db.dogs.find((candidate) => candidate.id === booking.dogId) : undefined
    const groomingIds = new Set(db.categories.filter((item) => item.serviceLine === "grooming").map((item) => item.id))
    const previousCuts = dog
      ? db.bookings
          .filter((item) => item.dogId === dog.id && item.id !== booking.id && groomingIds.has(item.categoryId))
          .sort((a, b) => b.startAt.localeCompare(a.startAt))
          .slice(0, 8)
          .map((item) => ({
            id: item.id,
            startAt: item.startAt,
            categoryName: db.categories.find((candidate) => candidate.id === item.categoryId)?.name ?? "Grooming",
            notes: item.groomNotes,
            photoUrl: item.haircutPhotoUrl,
          }))
      : []
    return {
      id: booking.id,
      reference: booking.reference,
      startAt: booking.startAt,
      status: booking.status,
      categoryName: category.name,
      groomNotes: booking.groomNotes,
      haircutPhotoUrl: booking.haircutPhotoUrl,
      haircutPhotoName: booking.haircutPhotoName,
      extraChargeFlagged: booking.extraChargeFlagged,
      clientName: client ? `${client.firstName} ${client.lastName}` : "Client",
      dog: dog
        ? {
            id: dog.id,
            name: dog.name,
            breed: dog.breed,
            weightKg: dog.weightKg,
            weightBand: category.weightBands.length ? bandForWeight(category.weightBands, dog.weightKg).label : null,
            photoUrl: dog.photoUrl,
            haircutNotes: dog.haircutNotes,
            flags: dog.flags,
          }
        : null,
      previousCuts,
      extraOptions:
        booking.status === "cancelled" || booking.status === "completed" || booking.status === "no_show"
          ? []
          : extraOptions(db, booking, category, dog),
      canMarkReady: booking.status === "confirmed" || booking.status === "checked_in",
    }
  })
}

export function saveGroomNotes(bookingId: Id, notes: string) {
  return request(() => {
    const { booking } = openGroom(bookingId)
    const data = parseInput(groomNotesSchema, { notes })
    booking.groomNotes = data.notes.trim()
    return { id: booking.id }
  })
}

/** Groomers mark the dog ready. They do not check the dog in or take payment. */
export function saveHaircutPhoto(bookingId: Id, input: { fileName: string; previewUrl: string }) {
  return request(() => {
    const { booking } = openGroom(bookingId)
    const data = parseInput(haircutPhotoSchema, input)
    booking.haircutPhotoUrl = data.previewUrl
    booking.haircutPhotoName = data.fileName
    return { id: booking.id }
  })
}

export function clearHaircutPhoto(bookingId: Id) {
  return request(() => {
    const { booking } = openGroom(bookingId)
    booking.haircutPhotoUrl = null
    booking.haircutPhotoName = null
    return { id: booking.id }
  })
}

export function setExtraChargeFlag(bookingId: Id, flagged: boolean) {
  return request(() => {
    const { booking } = openGroom(bookingId)
    booking.extraChargeFlagged = flagged
    return { id: booking.id, extraChargeFlagged: booking.extraChargeFlagged }
  })
}

export function markGroomReady(bookingId: Id) {
  return request(() => {
    const { booking } = openGroom(bookingId)
    if (booking.status !== "confirmed" && booking.status !== "checked_in") {
      fail("VALIDATION_ERROR", "This groom can't be marked ready.")
    }
    booking.status = "ready_for_pickup"
    return { id: booking.id, status: booking.status }
  })
}
