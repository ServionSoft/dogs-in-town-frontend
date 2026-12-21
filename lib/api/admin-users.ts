import { ApiError, notFound, parseInput, request } from "@/lib/api/client"
import { beginAdmin, commitAdmin } from "@/lib/api/admin-save"
import { DEMO_PASSWORD, setCredential } from "@/lib/mock/credentials"
import { getDb } from "@/lib/mock/db"
import type { Id } from "@/lib/types"
import { CAPABILITY_LABELS, capabilityMatrix, type Capability } from "@/lib/permissions"
import { setRoleCapabilityOverride, type StaffRole } from "@/lib/role-access"
import { inviteSchema, staffSchema, type InviteInput, type StaffInput } from "@/lib/validation/admin"

function fail(message: string): never {
  throw new ApiError("VALIDATION_ERROR", message)
}

export function listStaffUsers() {
  return request(() => {
    beginAdmin("users.manage")
    return getDb().staffUsers
  })
}

export function updateStaffUser(userId: Id, input: StaffInput) {
  return request(() => {
    const session = beginAdmin("users.manage")
    const data = parseInput(staffSchema, input)
    const db = getDb()
    const user = db.staffUsers.find((candidate) => candidate.id === userId)
    if (!user) notFound("Staff user")
    const known = new Set(db.sites.map((site) => site.id))
    if (data.siteIds.some((id) => !known.has(id))) fail("Choose sites from the catalogue.")
    if (!data.active && user.id === session.userId) fail("You cannot deactivate the account you are signed in with.")
    const activeAdmins = db.staffUsers.filter((candidate) => candidate.role === "admin" && candidate.active && candidate.id !== user.id)
    const stillAdmin = data.active && data.role === "admin"
    if (!stillAdmin && user.role === "admin" && activeAdmins.length === 0) {
      fail("Keep at least one active admin.")
    }
    const previous = user.role
    user.role = data.role
    user.siteIds = data.siteIds
    user.active = data.active
    commitAdmin(
      session,
      "user.role_change",
      "staff_user",
      user.id,
      previous === user.role ? `Updated access for ${user.name}.` : `Changed ${user.name} from ${previous} to ${user.role}.`
    )
    return { id: user.id }
  })
}

export function inviteStaffUser(input: InviteInput) {
  return request(() => {
    const session = beginAdmin("users.manage")
    const data = parseInput(inviteSchema, input)
    const db = getDb()
    const email = data.email.toLowerCase()
    if (db.staffUsers.some((user) => user.email.toLowerCase() === email)) fail("A staff user already uses that email.")
    if (db.clients.some((client) => client.email.toLowerCase() === email)) fail("A client already uses that email.")
    const known = new Set(db.sites.map((site) => site.id))
    if (data.siteIds.some((id) => !known.has(id))) fail("Choose sites from the catalogue.")
    const user = {
      id: `staff-live-${db.staffUsers.length + 1}`,
      name: data.name,
      email,
      role: data.role,
      siteIds: data.siteIds,
      isSharedShopLogin: false,
      active: data.active,
    }
    db.staffUsers.push(user)
    setCredential(email, { userId: user.id, kind: "staff", password: DEMO_PASSWORD })
    commitAdmin(session, "user.role_change", "staff_user", user.id, `Invited ${user.name} as ${user.role}.`)
    return { id: user.id, emailQueued: true as const }
  })
}

const STAFF_ROLES: StaffRole[] = ["front_desk", "groomer", "driver", "manager", "admin"]

export function getRoleCapabilities() {
  return request(() => {
    beginAdmin("users.manage")
    return capabilityMatrix()
  })
}

export function updateRoleCapabilities(input: Record<StaffRole, string[]>) {
  return request(() => {
    const session = beginAdmin("users.manage")
    const known = new Set(Object.keys(CAPABILITY_LABELS))
    const next = {} as Record<StaffRole, Capability[]>
    for (const role of STAFF_ROLES) {
      const list = input[role] ?? []
      if (list.some((item) => !known.has(item))) fail("Choose capabilities from the list.")
      next[role] = [...new Set(list)] as Capability[]
    }
    setRoleCapabilityOverride(next)
    commitAdmin(session, "user.role_change", "role", "capabilities", "Updated the role capability matrix.")
    return next
  })
}
