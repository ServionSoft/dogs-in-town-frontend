import type { ServiceCategory, ServiceLine } from "@/lib/types"

export const BOOKING_HORIZON_DAYS = 60
export const MAX_DATES_PER_BOOKING = 10
export const MAX_RECURRING_WEEKS = 12
export const MAX_BOARDING_NIGHTS = 21

function times(startHour: number, endHour: number, stepMinutes: number) {
  const result: string[] = []
  for (let minutes = startHour * 60; minutes <= endHour * 60; minutes += stepMinutes) {
    result.push(`${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`)
  }
  return result
}

/** Start times offered per service line (drop-off or appointment start, Sydney time). */
const SLOT_TIMES: Record<ServiceLine, string[]> = {
  intro: ["08:00", "09:00", "10:00"],
  playcare: times(7, 9.5, 30),
  adventures: times(7, 8.5, 30),
  grooming: times(8, 14, 60),
  boarding: [...times(7, 10, 60), ...times(16, 18, 60)],
  pawties: ["11:00", "14:00"],
  puppy_yoga: ["09:00", "10:30"],
}

const HALF_DAY_EXTRA_TIMES = ["12:30", "13:00"]

export function slotTimesFor(category: Pick<ServiceCategory, "serviceLine">, durationMinutes: number) {
  const base = SLOT_TIMES[category.serviceLine]
  return category.serviceLine === "playcare" && durationMinutes <= 300 ? [...base, ...HALF_DAY_EXTRA_TIMES] : base
}

/** 0 = Sunday … 6 = Saturday. Every shop is closed on Sunday; Puppy Yoga runs Saturdays only. */
export function closedReason(category: Pick<ServiceCategory, "serviceLine">, weekdayIndex: number) {
  if (weekdayIndex === 0) return "Closed on Sundays"
  if (category.serviceLine === "puppy_yoga" && weekdayIndex !== 6) return "Puppy Yoga runs on Saturdays"
  return null
}

export function allowsMultipleDates(category: Pick<ServiceCategory, "serviceLine">) {
  return ["playcare", "adventures", "grooming", "puppy_yoga"].includes(category.serviceLine)
}

export function allowsWeeklyRepeat(category: Pick<ServiceCategory, "serviceLine">) {
  return ["playcare", "adventures"].includes(category.serviceLine)
}
