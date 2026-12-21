import { SITES } from "@/lib/mock/catalogue"
import { addDays, MOCK_TODAY, weekday } from "@/lib/mock/dates"
import type { Random } from "@/lib/mock/random"
import { STAFF_USERS } from "@/lib/mock/staff"
import type {
  AuditAction,
  AuditLog,
  DailyMetric,
  Integration,
  IntegrationProvider,
  IsoDate,
  ServiceLine,
  SyncEvent,
  SyncEventStatus,
  XeroMapping,
} from "@/lib/types"

export function generateIntegrations(): Integration[] {
  const hoursAgo = (hours: number) =>
    new Date(Date.now() - hours * 3_600_000).toISOString()
  return [
    { provider: "acuity", name: "Acuity Scheduling", purpose: "Calendars, availability, appointments, clients, forms, packages, coupons, notifications", health: "healthy", lastSyncAt: hoursAgo(0.05), failedLast24h: 0, isRequiredAtLaunch: true },
    { provider: "stripe", name: "Stripe", purpose: "Deposits, full payments, card on file, memberships, refunds", health: "healthy", lastSyncAt: hoursAgo(0.1), failedLast24h: 1, isRequiredAtLaunch: true },
    { provider: "xero", name: "Xero", purpose: "Reconciled posting of Stripe, portal and Lightspeed takings, fees and refunds by site", health: "degraded", lastSyncAt: hoursAgo(5), failedLast24h: 3, isRequiredAtLaunch: true },
    { provider: "lightspeed", name: "Lightspeed Retail", purpose: "In-store balances against bookings, member discount, sales to Xero", health: "healthy", lastSyncAt: hoursAgo(0.5), failedLast24h: 0, isRequiredAtLaunch: true },
    { provider: "shopify", name: "Shopify", purpose: "Shared client and member details, member discount, sales to Xero", health: "healthy", lastSyncAt: hoursAgo(2), failedLast24h: 0, isRequiredAtLaunch: true },
    { provider: "mailchimp", name: "Mailchimp", purpose: "Client sync with service, site and membership tags", health: "healthy", lastSyncAt: hoursAgo(1), failedLast24h: 0, isRequiredAtLaunch: true },
    { provider: "analytics", name: "GA4, Google Ads and Meta", purpose: "Booking funnel and purchase conversion events", health: "healthy", lastSyncAt: hoursAgo(0.2), failedLast24h: 0, isRequiredAtLaunch: true },
    { provider: "deputy", name: "Deputy", purpose: "Optional staffing data for reporting", health: "not_connected", lastSyncAt: null, failedLast24h: 0, isRequiredAtLaunch: false },
  ]
}

const EVENT_TYPES: Record<Exclude<IntegrationProvider, "deputy">, string[]> = {
  acuity: ["appointment.scheduled", "appointment.rescheduled", "appointment.canceled", "appointment.changed"],
  stripe: ["payment_intent.succeeded", "payment_intent.payment_failed", "charge.refunded", "invoice.paid"],
  xero: ["invoice.post", "payment.post", "bank_transaction.post"],
  lightspeed: ["sale.completed", "sale.refunded"],
  shopify: ["orders/create", "customers/update"],
  mailchimp: ["member.upsert"],
  analytics: ["purchase", "begin_checkout"],
}

const ERRORS: Partial<Record<IntegrationProvider, string>> = {
  xero: "Tracking category 'Site' option 'Zetland' not found",
  stripe: "Authentication required for off-session payment",
  acuity: "Appointment not found (may have been deleted in Acuity)",
  lightspeed: "No booking reference on sale; cannot match to booking",
}

/** Transaction types named on the Xero integration. Account, tax and tracking stay placeholders. */
export function generateXeroMappings(): XeroMapping[] {
  return [
    "Stripe takings",
    "Portal takings",
    "Stripe fees",
    "Refunds",
    "Lightspeed sales",
  ].map((transactionType, index) => ({
    id: `xero-map-${index + 1}`,
    transactionType,
    accountName: "Placeholder",
    taxRateName: "Placeholder",
    trackingCategory: "Site",
  }))
}

export function generateSyncEvents(random: Random): SyncEvent[] {
  return Array.from({ length: 48 }, (_, index) => {
    const provider = random.weighted([
      ["acuity", 30],
      ["stripe", 25],
      ["xero", 15],
      ["lightspeed", 12],
      ["shopify", 6],
      ["mailchimp", 6],
      ["analytics", 6],
    ] as const) as keyof typeof EVENT_TYPES
    const status = random.weighted<SyncEventStatus>([
      ["processed", 82],
      ["failed", provider in ERRORS ? 9 : 0],
      ["retrying", provider in ERRORS ? 4 : 0],
      ["ignored_duplicate", 5],
    ])
    const receivedAt = new Date(Date.now() - random.int(5, 72 * 60) * 60_000).toISOString()
    return {
      id: `sync-${String(index + 1).padStart(4, "0")}`,
      provider,
      externalEventId: `evt_mock_${random.digits(12)}`,
      eventType: random.pick(EVENT_TYPES[provider]),
      status,
      receivedAt,
      processedAt: status === "processed" || status === "ignored_duplicate" ? receivedAt : null,
      retryCount: status === "retrying" ? random.int(1, 3) : status === "failed" ? 5 : 0,
      errorSummary: status === "failed" || status === "retrying" ? ERRORS[provider] ?? "Unknown error" : null,
      payload: { id: random.digits(8), source: provider },
    }
  }).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
}

const AUDIT_TEMPLATES: { action: AuditAction; entityType: string; summary: string }[] = [
  { action: "booking.confirm", entityType: "booking", summary: "Confirmed grooming request" },
  { action: "payment.charge_balance", entityType: "booking", summary: "Charged outstanding balance to card on file" },
  { action: "payment.refund", entityType: "payment", summary: "Refunded cancelled Playcare booking" },
  { action: "wallet.adjust", entityType: "wallet", summary: "Issued $30 credit for cancelled groom" },
  { action: "login_on_behalf.start", entityType: "client", summary: "Logged in as client to check membership" },
  { action: "login_on_behalf.end", entityType: "client", summary: "Ended Login On Behalf session" },
  { action: "membership.pause_approve", entityType: "membership", summary: "Approved membership pause with vet letter" },
  { action: "catalogue.update", entityType: "service", summary: "Changed Full Groom Large price" },
  { action: "booking.cancel", entityType: "booking", summary: "Cancelled booking at client request" },
]

export function generateAuditLogs(random: Random): AuditLog[] {
  const actors = STAFF_USERS.filter((user) => user.role !== "groomer" && user.role !== "driver")
  return Array.from({ length: 36 }, (_, index) => {
    const template = random.pick(AUDIT_TEMPLATES)
    const actor = random.pick(actors)
    return {
      id: `audit-${String(index + 1).padStart(4, "0")}`,
      actorId: actor.id,
      actorRole: actor.role,
      siteId: random.pick(actor.siteIds),
      action: template.action,
      entityType: template.entityType,
      entityId: `${template.entityType}-${random.digits(4)}`,
      summary: template.summary,
      createdAt: new Date(Date.now() - random.int(10, 30 * 24 * 60) * 60_000).toISOString(),
    }
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

const BASE_DAILY: Record<ServiceLine, number> = {
  playcare: 22,
  adventures: 6,
  grooming: 9,
  boarding: 4,
  intro: 2,
  pawties: 0.3,
  puppy_yoga: 6,
}

const AVERAGE_VALUE_CENTS: Record<ServiceLine, number> = {
  playcare: 7600,
  adventures: 10800,
  grooming: 14500,
  boarding: 31000,
  intro: 3800,
  pawties: 20500,
  puppy_yoga: 6500,
}

const SITE_SCALE: Record<string, number> = {
  alexandria: 1.3,
  marrickville: 1.15,
  paddington: 0.9,
  edgecliff: 0.8,
  zetland: 0.95,
}

function isSchoolHoliday(date: IsoDate) {
  const [, month, day] = date.split("-").map(Number)
  return (
    (month === 12 && day >= 18) ||
    month === 1 ||
    (month === 4 && day >= 12 && day <= 27) ||
    (month === 7 && day >= 5 && day <= 20) ||
    (month === 9 && day >= 27) ||
    (month === 10 && day <= 12)
  )
}

export function generateDailyMetrics(random: Random, days = 84): DailyMetric[] {
  const metrics: DailyMetric[] = []
  const lines = Object.keys(BASE_DAILY) as ServiceLine[]
  for (let offset = -days + 1; offset <= 0; offset += 1) {
    const date = addDays(MOCK_TODAY, offset)
    const day = weekday(date)
    if (day === 0) continue
    const holidayBoost = isSchoolHoliday(date) ? 1.25 : 1
    for (const site of SITES) {
      for (const line of lines) {
        if (line === "puppy_yoga" && site.id !== "marrickville") continue
        if (line === "puppy_yoga" && day !== 6 && day !== 3) continue
        const weekdayFactor = line === "grooming" && day === 6 ? 1.3 : day === 1 || day === 5 ? 1.1 : 1
        const boardingBoost = line === "boarding" ? holidayBoost * 1.2 : 1
        const expected = BASE_DAILY[line] * SITE_SCALE[site.id] * weekdayFactor * holidayBoost * boardingBoost
        const bookings = Math.max(0, Math.round(expected * (0.75 + random.next() * 0.5)))
        const dogs = Math.round(bookings * 1.08)
        const revenueCents = bookings * AVERAGE_VALUE_CENTS[line]
        const isDeposit = line === "grooming" || line === "boarding"
        metrics.push({
          date,
          siteId: site.id,
          serviceLine: line,
          bookings,
          dogs,
          newDogs: Math.round(dogs * (line === "intro" ? 1 : 0.06)),
          revenueCents,
          depositsCents: isDeposit ? bookings * (line === "boarding" ? 12000 : 3000) : 0,
          balancesCollectedCents: isDeposit ? Math.round(revenueCents * 0.72) : 0,
          noShows: random.chance(0.12) ? 1 : 0,
          cancellations: random.chance(0.2) ? random.int(1, 2) : 0,
        })
      }
    }
  }
  return metrics
}
