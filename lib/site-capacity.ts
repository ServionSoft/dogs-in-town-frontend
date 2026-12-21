/** Day-care places per site. Frontend mock figures until the backend owns capacity. */
export const SITE_CAPACITY: Record<string, number> = {
  alexandria: 40,
  marrickville: 32,
  paddington: 24,
  edgecliff: 20,
  zetland: 28,
}

export function capacityForSite(siteId: string) {
  return SITE_CAPACITY[siteId] ?? 24
}

export function occupancyStatus(booked: number, capacity: number) {
  if (capacity <= 0) return "unknown" as const
  const ratio = booked / capacity
  if (ratio >= 1) return "full" as const
  if (ratio >= 0.85) return "nearly_full" as const
  return "available" as const
}
