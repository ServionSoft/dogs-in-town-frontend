import type { Capability } from "@/lib/permissions"
import type { Role } from "@/lib/types"

export type StaffRole = Exclude<Role, "client">
export type RoleCapabilityMap = Record<StaffRole, Capability[]>

let current: RoleCapabilityMap | null = null

export function roleCapabilityOverride() {
  return current
}

export function setRoleCapabilityOverride(value: RoleCapabilityMap | null) {
  current = value
}
