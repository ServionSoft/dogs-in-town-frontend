import { apiGet } from "@/lib/api/http"
import type { BookingSummary } from "@/lib/api/bookings"
import type { Id, IsoDateTime } from "@/lib/types"

export type PassSummary = {
  id: Id
  name: string
  visitsLeft: number
  visitsTotal: number
  expiresAt: string
}

export type AccountAlert = {
  title: string
  description: string
  href: string
}

export type AccountDashboard = {
  firstName: string
  nextBooking: BookingSummary | null
  passes: PassSummary[]
  walletBalanceCents: number
  membership: { name: string; status: string } | null
  giftCards: { id: Id; code: string; balanceCents: number }[]
  alerts: AccountAlert[]
}

export function getAccountDashboard() {
  return apiGet<AccountDashboard>("/api/v1/customers/me/dashboard")
}

export type PackageRedemption = { bookingId: Id; reference: string; dogName: string; startAt: IsoDateTime }

export type MyPackage = {
  id: Id
  name: string
  code: string
  status: "active" | "expired" | "used_up"
  visitsLeft: number
  visitsTotal: number
  expiresAt: IsoDateTime
  dogNames: string[]
  redemptions: PackageRedemption[]
}

export async function getMyPackages() {
  const overview = await apiGet<{ client: { id: Id } }>("/api/v1/customers/me")
  return apiGet<MyPackage[]>(`/api/v1/commerce/packages/${overview.client.id}`)
}
