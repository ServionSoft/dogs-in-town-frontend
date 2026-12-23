import type { DayAvailability } from "@/lib/api/booking"

/** Closed days stay selectable so the customer can read why no times are offered. */
export function isDateUnavailable(day: DayAvailability | undefined) {
  if (!day) return true
  if (day.closedReason) return false
  return !day.slots.some((slot) => slot.available)
}
