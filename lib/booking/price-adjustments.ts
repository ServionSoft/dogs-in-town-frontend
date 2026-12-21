import { addDays } from "@/lib/dates"
import type { MockDb } from "@/lib/mock/db"
import type { CatalogueRules, Id, IsoDate, ServiceCategory } from "@/lib/types"

/** Active members get the catalogue percent off grooming. Retail is outside this portal. */
export function memberDiscountPercent(db: MockDb, clientId: Id | null, category: ServiceCategory) {
  if (!clientId || category.serviceLine !== "grooming" || db.rules.memberDiscountPercent <= 0) return 0
  const active = db.memberships.some((membership) => membership.clientId === clientId && membership.status === "active")
  return active ? db.rules.memberDiscountPercent : 0
}

/** 25% (or the saved percent) of the stay that falls on a configured long-weekend date. */
export function surchargeCents(
  priceCents: number,
  start: IsoDate,
  nights: number,
  rules: Pick<CatalogueRules, "longWeekendDates" | "longWeekendSurchargePercent">
) {
  const percent = rules.longWeekendSurchargePercent
  if (percent <= 0 || rules.longWeekendDates.length === 0 || priceCents <= 0) return 0
  const span = Math.max(1, nights)
  const dates = new Set(rules.longWeekendDates)
  let hits = 0
  for (let offset = 0; offset < span; offset += 1) {
    if (dates.has(addDays(start, offset))) hits += 1
  }
  if (hits === 0) return 0
  return Math.round((priceCents / span) * hits * (percent / 100))
}
