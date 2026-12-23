import { apiGet, apiSend } from "@/lib/api/http"
import type { Id } from "@/lib/types"

export type StaffClientFile = {
  id: Id
  name: string
  email: string
  phone: string
  notes: string
  address: string
  homeSiteName: string
  canImpersonate: boolean
  active: boolean
  emailVerified: boolean
  dogs: { id: Id; name: string; breed: string; introStatus: string; flags: string[] }[]
  bookings: { id: Id; reference: string; startAt: string; categoryName: string; status: string }[]
  passes: { id: Id; name: string; code: string; status: string; visitsLeft: number; expiresAt: string }[]
  memberships: { id: Id; name: string; code: string; status: string }[]
  walletBalanceCents: number
  cards: { brand: string; last4: string }[]
}

export function getStaffClient(clientId: Id) {
  return apiGet<StaffClientFile>(`/api/v1/customers/${clientId}/staff`)
}

export function setClientActive(clientId: Id, active: boolean) {
  return apiSend<{ id: Id; active: boolean }>(`/api/v1/customers/${clientId}/status`, "PATCH", { active })
}
