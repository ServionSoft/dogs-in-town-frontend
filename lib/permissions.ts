import type { Role, Session } from "@/lib/types"
import { roleCapabilityOverride, type StaffRole } from "@/lib/role-access"
import { readSession } from "@/lib/session"

export type Capability =
  | "bookings.view"
  | "bookings.confirm"
  | "bookings.check_in"
  | "bookings.add_extras"
  | "payments.charge_balance"
  | "payments.refund"
  | "payments.custom_charge"
  | "payments.approve_over_limit"
  | "wallet.adjust"
  | "approvals.decide"
  | "clients.view"
  | "login_on_behalf"
  | "grooming.view"
  | "transport.view"
  | "reports.view"
  | "reports.all_sites"
  | "catalogue.manage"
  | "coupons.manage"
  | "users.manage"
  | "integrations.view"
  | "audit.view"

const ROLE_CAPABILITIES: Record<Exclude<Role, "client">, Capability[]> = {
  front_desk: [
    "bookings.view",
    "bookings.confirm",
    "bookings.check_in",
    "bookings.add_extras",
    "payments.charge_balance",
    "clients.view",
    "grooming.view",
    "transport.view",
    "reports.view",
  ],
  groomer: ["bookings.view", "bookings.add_extras", "grooming.view"],
  driver: ["transport.view"],
  manager: [
    "bookings.view",
    "bookings.confirm",
    "bookings.check_in",
    "bookings.add_extras",
    "payments.charge_balance",
    "payments.refund",
    "payments.approve_over_limit",
    "wallet.adjust",
    "approvals.decide",
    "clients.view",
    "login_on_behalf",
    "grooming.view",
    "transport.view",
    "reports.view",
    "audit.view",
  ],
  admin: [
    "bookings.view",
    "bookings.confirm",
    "bookings.check_in",
    "bookings.add_extras",
    "payments.charge_balance",
    "payments.refund",
    "payments.custom_charge",
    "payments.approve_over_limit",
    "wallet.adjust",
    "approvals.decide",
    "clients.view",
    "login_on_behalf",
    "grooming.view",
    "transport.view",
    "reports.view",
    "reports.all_sites",
    "catalogue.manage",
    "coupons.manage",
    "users.manage",
    "integrations.view",
    "audit.view",
  ],
}

export function can(role: Role | null | undefined, capability: Capability) {
  if (!role || role === "client") return false
  const session = readSession()
  if (session?.role === role && Array.isArray(session.capabilities)) {
    return session.capabilities.includes(capability)
  }
  const override = roleCapabilityOverride()
  const list = override?.[role] ?? ROLE_CAPABILITIES[role]
  return list.includes(capability)
}

export function capabilityMatrix() {
  const override = roleCapabilityOverride()
  return (Object.keys(ROLE_CAPABILITIES) as StaffRole[]).reduce(
    (map, role) => {
      map[role] = [...(override?.[role] ?? ROLE_CAPABILITIES[role])]
      return map
    },
    {} as Record<StaffRole, Capability[]>
  )
}

export const CAPABILITY_LABELS: Record<Capability, string> = {
  "bookings.view": "View bookings",
  "bookings.confirm": "Confirm requests",
  "bookings.check_in": "Check in and out",
  "bookings.add_extras": "Add extras",
  "payments.charge_balance": "Charge a balance",
  "payments.refund": "Refund",
  "payments.custom_charge": "Charge any amount (custom charge)",
  "payments.approve_over_limit": "Approve a charge over the limit",
  "wallet.adjust": "Adjust the wallet",
  "approvals.decide": "Decide approvals",
  "clients.view": "View clients",
  "login_on_behalf": "Log in on behalf",
  "grooming.view": "Grooming board",
  "transport.view": "Transport run",
  "reports.view": "View reports",
  "reports.all_sites": "All-sites reports",
  "catalogue.manage": "Manage the catalogue",
  "coupons.manage": "Manage package coupons",
  "users.manage": "Manage users",
  "integrations.view": "View integrations",
  "audit.view": "View the audit log",
}

export function isStaffRole(role: Role | null | undefined): role is Exclude<Role, "client"> {
  return !!role && role !== "client"
}

/** Clients, or staff acting on behalf of a client. */
export function canActAsClient(session: Session) {
  return session.role === "client" || session.impersonatingClientId !== null
}

export const ROLE_LABELS: Record<Role, string> = {
  client: "Client",
  front_desk: "Front desk",
  groomer: "Groomer",
  driver: "Driver",
  manager: "Site lead / manager",
  admin: "Admin",
}
