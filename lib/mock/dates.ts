import { todaySydney } from "@/lib/format"
import type { IsoDate } from "@/lib/types"

export { addDays, addMinutes, addMonths, sydneyDateTime, weekday } from "@/lib/dates"

export const MOCK_TODAY: IsoDate = todaySydney()
