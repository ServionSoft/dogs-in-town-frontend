import { apiGet, apiSend } from "@/lib/api/http"
import type { Capability } from "@/lib/permissions"
import type { Id, StaffUser } from "@/lib/types"
import type { InviteInput, StaffInput } from "@/lib/validation/admin"

export function listStaffUsers(query?: string) {
  return apiGet<StaffUser[]>(`/api/v1/admin/staff${query ? `?query=${encodeURIComponent(query)}` : ""}`)
}

export function updateStaffUser(userId: Id, input: StaffInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/staff/${userId}`, "PATCH", input)
}

export function inviteStaffUser(input: InviteInput) {
  return apiSend<{ id: Id; emailQueued: boolean }>("/api/v1/admin/staff", "POST", input)
}

export function getRoleCapabilities() {
  return apiGet<Record<string, Capability[]>>("/api/v1/admin/roles")
}

export function updateRoleCapabilities(input: Record<string, Capability[]>) {
  return apiSend<Record<string, Capability[]>>("/api/v1/admin/roles", "PUT", input)
}
