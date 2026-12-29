import {
  BarChart3Icon,
  BoxesIcon,
  CalendarCheckIcon,
  CalendarDaysIcon,
  CarIcon,
  ClipboardCheckIcon,
  CreditCardIcon,
  DogIcon,
  BusIcon,
  FileTextIcon,
  FolderTreeIcon,
  ListIcon,
  ScaleIcon,
  GiftIcon,
  HandCoinsIcon,
  ActivityIcon,
  HistoryIcon,
  BellIcon,
  InboxIcon,
  LayoutDashboardIcon,
  MapPinIcon,
  PackageIcon,
  PlugIcon,
  ReceiptIcon,
  RepeatIcon,
  ScissorsIcon,
  ScrollTextIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  TagIcon,
  TicketPercentIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react"

import { can, type Capability } from "@/lib/permissions"
import type { Role } from "@/lib/types"

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
  capability?: Capability
}

export type NavGroup = {
  title: string
  items: NavItem[]
}

export const SIGN_IN_PATH = "/login"
export const DEMO_ACCOUNTS_PATH = "/dev/login-as"

/** Only same-origin paths are allowed as post-login redirects (prevents open redirects). */
export function safeNextPath(value: string | string[] | undefined) {
  if (typeof value !== "string") return null
  return value.startsWith("/") && !value.startsWith("//") ? value : null
}

export function withNext(path: string, next: string | null) {
  return next ? `${path}?next=${encodeURIComponent(next)}` : path
}

export const PUBLIC_NAV: Pick<NavItem, "title" | "href">[] = [
  { title: "Book", href: "/book" },
  { title: "Packages", href: "/packages" },
  { title: "Memberships", href: "/memberships" },
  { title: "Gift cards", href: "/gift-cards" },
  { title: "Locations", href: "/locations" },
]

export const ACCOUNT_NAV: NavItem[] = [
  { title: "Overview", href: "/account", icon: LayoutDashboardIcon },
  { title: "Bookings", href: "/account/bookings", icon: CalendarDaysIcon },
  { title: "Dogs", href: "/account/dogs", icon: DogIcon },
  { title: "Packages", href: "/account/packages", icon: PackageIcon },
  { title: "Membership", href: "/account/membership", icon: RepeatIcon },
  { title: "Wallet", href: "/account/wallet", icon: WalletIcon },
  { title: "Payment methods", href: "/account/payment-methods", icon: CreditCardIcon },
  { title: "Receipts", href: "/account/receipts", icon: ReceiptIcon },
  { title: "Notifications", href: "/account/notifications", icon: BellIcon },
  { title: "Profile", href: "/account/profile", icon: UserIcon },
]

const BACKOFFICE_NAV: NavGroup[] = [
  {
    title: "Operations",
    items: [
      { title: "Today", href: "/staff/today", icon: CalendarCheckIcon, capability: "bookings.view" },
      { title: "Notifications", href: "/staff/notifications", icon: BellIcon },
      { title: "Bookings", href: "/staff/bookings", icon: CalendarDaysIcon, capability: "bookings.view" },
      { title: "Requests", href: "/staff/requests", icon: InboxIcon, capability: "bookings.confirm" },
      { title: "Grooming", href: "/staff/grooming", icon: ScissorsIcon, capability: "grooming.view" },
      { title: "Transport", href: "/staff/transport", icon: CarIcon, capability: "transport.view" },
      { title: "Clients", href: "/staff/clients", icon: UsersIcon, capability: "clients.view" },
      { title: "Approvals", href: "/staff/approvals", icon: ClipboardCheckIcon, capability: "approvals.decide" },
      { title: "Adjustments", href: "/staff/adjustments", icon: SlidersHorizontalIcon, capability: "wallet.adjust" },
      { title: "Custom charge", href: "/staff/custom-charge", icon: HandCoinsIcon, capability: "payments.custom_charge" },
    ],
  },
  {
    title: "Reports",
    items: [{ title: "Reports", href: "/reports", icon: BarChart3Icon, capability: "reports.view" }],
  },
  {
    title: "Admin",
    items: [
      { title: "Overview", href: "/admin", icon: LayoutDashboardIcon, capability: "catalogue.manage" },
      { title: "Sites", href: "/admin/sites", icon: MapPinIcon, capability: "catalogue.manage" },
      { title: "Categories", href: "/admin/categories", icon: ListIcon, capability: "catalogue.manage" },
      { title: "Services", href: "/admin/services", icon: SettingsIcon, capability: "catalogue.manage" },
      { title: "Add-ons", href: "/admin/add-ons", icon: TagIcon, capability: "catalogue.manage" },
      { title: "Packages", href: "/admin/packages", icon: BoxesIcon, capability: "catalogue.manage" },
      { title: "Package categories", href: "/admin/package-categories", icon: FolderTreeIcon, capability: "catalogue.manage" },
      { title: "Coupons", href: "/admin/coupons", icon: TicketPercentIcon, capability: "coupons.manage" },
      { title: "Memberships", href: "/admin/memberships", icon: RepeatIcon, capability: "catalogue.manage" },
      { title: "Gift cards", href: "/admin/gift-cards", icon: GiftIcon, capability: "catalogue.manage" },
      { title: "Forms", href: "/admin/forms", icon: FileTextIcon, capability: "catalogue.manage" },
      { title: "Terms", href: "/admin/terms", icon: ScrollTextIcon, capability: "catalogue.manage" },
      { title: "Rules", href: "/admin/rules", icon: ScaleIcon, capability: "catalogue.manage" },
      { title: "Transport zones", href: "/admin/transport-zones", icon: BusIcon, capability: "catalogue.manage" },
      { title: "Users", href: "/admin/users", icon: ShieldCheckIcon, capability: "users.manage" },
      { title: "Settings", href: "/admin/settings", icon: SettingsIcon, capability: "settings.manage" },
      { title: "Email", href: "/admin/email", icon: InboxIcon, capability: "email.manage" },
      { title: "Notifications", href: "/admin/notifications", icon: BellIcon, capability: "notifications.manage" },
      { title: "Security", href: "/admin/security", icon: ShieldCheckIcon, capability: "security.manage" },
      { title: "Files", href: "/admin/files", icon: FileTextIcon, capability: "files.manage" },
      { title: "Jobs", href: "/admin/jobs", icon: SlidersHorizontalIcon, capability: "jobs.manage" },
      { title: "Health", href: "/admin/health", icon: ActivityIcon, capability: "health.view" },
      { title: "Integrations", href: "/admin/integrations", icon: PlugIcon, capability: "integrations.view" },
      { title: "Sync exceptions", href: "/admin/sync-exceptions", icon: ScrollTextIcon, capability: "integrations.view" },
      { title: "Audit log", href: "/admin/audit", icon: HistoryIcon, capability: "audit.view" },
    ],
  },
]

export function backofficeNavFor(role: Role | null | undefined): NavGroup[] {
  return BACKOFFICE_NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.capability || can(role, item.capability)),
  })).filter((group) => group.items.length > 0)
}

/** Capability needed for a back-office path, from the most specific matching nav item. */
export function capabilityForPath(pathname: string): Capability | null {
  if (pathname === "/staff/dogs" || pathname.startsWith("/staff/dogs/")) return "clients.view"
  // Non-admins land here too and are redirected to the first admin screen they can open.
  if (pathname === "/admin") return null
  const match = BACKOFFICE_NAV.flatMap((group) => group.items)
    .filter((item) => isActivePath(pathname, item.href))
    .sort((a, b) => b.href.length - a.href.length)[0]
  return match?.capability ?? null
}

export type Crumb = { title: string; href: string | null }

/** Section, screen, and a "Details" crumb for anything below a listed screen. */
export function backofficeTrail(pathname: string): Crumb[] {
  for (const group of BACKOFFICE_NAV) {
    const item = group.items
      .filter((candidate) => isActivePath(pathname, candidate.href))
      .sort((a, b) => b.href.length - a.href.length)[0]
    if (!item) continue
    const section: Crumb = { title: group.title, href: group.title === "Admin" ? "/admin" : null }
    if (pathname === item.href) return [section, { title: item.title, href: null }]
    return [section, { title: item.title, href: item.href }, { title: "Details", href: null }]
  }
  if (pathname.startsWith("/staff/dogs/")) {
    return [{ title: "Operations", href: null }, { title: "Clients", href: "/staff/clients" }, { title: "Dog", href: null }]
  }
  return []
}

/** Landing page after sign-in; drivers only see transport. */
export function homeForRole(role: Role) {
  if (role === "client") return "/account"
  if (role === "driver") return "/staff/transport"
  if (role === "groomer") return "/staff/grooming"
  return "/staff/today"
}

export function isActivePath(pathname: string, href: string) {
  if (href === "/account" || href === "/admin") return pathname === href
  if (href === "/reports") return pathname === href || pathname.startsWith("/reports/")
  return pathname === href || pathname.startsWith(`${href}/`)
}
