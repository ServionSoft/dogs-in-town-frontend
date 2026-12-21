import type { BookingStatus } from "@/lib/types"

/** Matches the booking terms: changes inside this window are not self-service. */
export const CHANGE_NOTICE_HOURS = 24

const CHANGEABLE = new Set<BookingStatus>(["requested", "confirmed"])

export type ChangeDecision = { allowed: true } | { allowed: false; reason: string }

export function changeDecision(
  booking: { status: BookingStatus; startAt: string },
  now = Date.now()
): ChangeDecision {
  if (!CHANGEABLE.has(booking.status)) {
    return { allowed: false, reason: "This booking can no longer be changed." }
  }
  const noticeMs = new Date(booking.startAt).getTime() - now
  if (noticeMs < CHANGE_NOTICE_HOURS * 60 * 60 * 1000) {
    return {
      allowed: false,
      reason: `Changes need at least ${CHANGE_NOTICE_HOURS} hours' notice. Contact the team and they'll help with a late change.`,
    }
  }
  return { allowed: true }
}
