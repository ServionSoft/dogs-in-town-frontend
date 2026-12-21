import { BUSINESS_TIME_ZONE } from "@/lib/format"
import type { IsoDate, IsoDateTime } from "@/lib/types"

function sydneyOffset(date: IsoDate) {
  const probe = new Date(`${date}T12:00:00Z`)
  const zonePart = new Intl.DateTimeFormat("en-US", {
    timeZone: BUSINESS_TIME_ZONE,
    timeZoneName: "shortOffset",
  })
    .formatToParts(probe)
    .find((part) => part.type === "timeZoneName")?.value
  const match = zonePart?.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/)
  if (!match) return "+10:00"
  const [, sign, hours, minutes = "00"] = match
  return `${sign}${hours.padStart(2, "0")}:${minutes}`
}

/** Builds an instant from a Sydney calendar date and wall-clock time. */
export function sydneyDateTime(date: IsoDate, hour: number, minute = 0): IsoDateTime {
  const hh = String(hour).padStart(2, "0")
  const mm = String(minute).padStart(2, "0")
  return new Date(`${date}T${hh}:${mm}:00${sydneyOffset(date)}`).toISOString()
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const value = new Date(`${date}T12:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

export function addMinutes(value: IsoDateTime, minutes: number): IsoDateTime {
  return new Date(new Date(value).getTime() + minutes * 60_000).toISOString()
}

export function addMonths(date: IsoDate, months: number): IsoDate {
  const value = new Date(`${date}T12:00:00Z`)
  value.setUTCMonth(value.getUTCMonth() + months)
  return value.toISOString().slice(0, 10)
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(date: IsoDate) {
  return new Date(`${date}T12:00:00Z`).getUTCDay()
}

/** Calendar widgets work in local Date objects; these convert without time-zone drift. */
export function isoDateToLocal(date: IsoDate) {
  const [year, month, day] = date.split("-").map(Number)
  return new Date(year, month - 1, day)
}

export function localToIsoDate(date: Date): IsoDate {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-")
}

export function datesInMonth(month: Date): IsoDate[] {
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const days = new Date(year, monthIndex + 1, 0).getDate()
  return Array.from({ length: days }, (_, index) => localToIsoDate(new Date(year, monthIndex, index + 1)))
}
