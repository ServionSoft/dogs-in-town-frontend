import type { Role, Session } from "@/lib/types"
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
  | "settings.manage"
  | "email.manage"
  | "notifications.manage"
  | "security.manage"
  | "files.manage"
  | "jobs.manage"
  | "health.view"

export function can(role: Role | null | undefined, capability: Capability) {
  if (!role || role === "client") return false
  const session = readSession()
  if (session?.role === role && Array.isArray(session.capabilities)) {
    return session.capabilities.includes(capability)
  }
  return false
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
  "settings.manage": "Manage general settings",
  "email.manage": "Manage email",
  "notifications.manage": "Manage notifications",
  "security.manage": "Manage security",
  "files.manage": "Manage files",
  "jobs.manage": "Manage jobs",
  "health.view": "View system health",
}

export function isStaffRole(role: Role | null | undefined): role is Exclude<Role, "client"> {
  return !!role && role !== "client"
}

/** Clients, or staff acting on behalf of a client. */
export function canActAsClient(session: Session) {
  return session.role === "client" || session.impersonatingClientId !== null
}

export const ROLE_LABELS: Record<string, string> = {
  client: "Client",
  front_desk: "Front desk",
  groomer: "Groomer",
  driver: "Driver",
  manager: "Site lead / manager",
  admin: "Admin",
}
