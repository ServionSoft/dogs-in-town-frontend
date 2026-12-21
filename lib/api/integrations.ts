import { z } from "zod"

import { recordAudit } from "@/lib/api/audit"
import { ApiError, notFound, paginate, parseInput, request } from "@/lib/api/client"
import { requireCapability } from "@/lib/api/guards"
import { getDb } from "@/lib/mock/db"
import type { Id, Integration, IntegrationProvider, SyncEvent } from "@/lib/types"

/** Display-only masks. These are not credentials. */
const MASKED_CONNECTION: Record<IntegrationProvider, { label: string; value: string }[]> = {
  acuity: [{ label: "API user", value: "user_••••demo" }],
  stripe: [{ label: "Secret key", value: "sk_test_••••demo" }],
  xero: [{ label: "Tenant", value: "••••demo" }],
  lightspeed: [{ label: "Account", value: "••••demo" }],
  shopify: [{ label: "Shop domain", value: "••••.myshopify.com" }],
  mailchimp: [{ label: "Audience", value: "••••demo" }],
  analytics: [{ label: "Measurement ID", value: "G-••••demo" }],
  deputy: [],
}

const PROVIDERS = new Set<IntegrationProvider>(Object.keys(MASKED_CONNECTION) as IntegrationProvider[])

function fail(message: string): never {
  throw new ApiError("VALIDATION_ERROR", message)
}

export function exceptionKind(event: Pick<SyncEvent, "provider">) {
  if (event.provider === "lightspeed") return "Unmatched POS payment"
  if (event.provider === "xero") return "Xero posting"
  return "Failed webhook"
}

export function isIntegrationProvider(value: string): value is IntegrationProvider {
  return PROVIDERS.has(value as IntegrationProvider)
}

export function getIntegration(provider: string) {
  return request(() => {
    requireCapability("integrations.view")
    if (!isIntegrationProvider(provider)) notFound("Integration")
    const integration = getDb().integrations.find((candidate) => candidate.provider === provider)
    if (!integration) notFound("Integration")
    return { ...integration, connection: MASKED_CONNECTION[provider] }
  })
}

function openException(eventId: Id) {
  const session = requireCapability("integrations.view")
  const db = getDb()
  const event = db.syncEvents.find((candidate) => candidate.id === eventId)
  if (!event) notFound("Sync event")
  if (event.status !== "failed" && event.status !== "retrying") {
    fail("This event is not waiting for a retry.")
  }
  const integration = db.integrations.find((candidate) => candidate.provider === event.provider)
  if (!integration) notFound("Integration")
  return { session, event, integration }
}

function settle(event: SyncEvent, integration: Integration) {
  event.retryCount += 1
  event.processedAt = new Date().toISOString()
  integration.failedLast24h = Math.max(0, integration.failedLast24h - 1)
  integration.lastSyncAt = event.processedAt
  if (integration.failedLast24h === 0 && integration.health === "degraded") integration.health = "healthy"
}

export function retrySyncEvent(eventId: Id) {
  return request(() => {
    const { session, event, integration } = openException(eventId)
    settle(event, integration)
    event.status = "processed"
    event.errorSummary = null
    recordAudit(session, {
      action: "sync.retry",
      entityType: "sync_event",
      entityId: event.id,
      summary: `Retried a ${event.provider} ${event.eventType} event.`,
    })
    return { id: event.id, status: event.status }
  })
}

export function resolveSyncEvent(eventId: Id) {
  return request(() => {
    const { session, event, integration } = openException(eventId)
    settle(event, integration)
    event.status = "resolved"
    event.errorSummary = "Resolved without reprocessing."
    recordAudit(session, {
      action: "sync.resolve",
      entityType: "sync_event",
      entityId: event.id,
      summary: `Resolved a ${event.provider} ${event.eventType} event without reprocessing.`,
    })
    return { id: event.id, status: event.status }
  })
}

export function listSyncExceptions(page = 1) {
  return request(() => {
    requireCapability("integrations.view")
    const items = getDb()
      .syncEvents.filter((event) => event.status === "failed" || event.status === "retrying")
      .map((event) => ({ ...event, kind: exceptionKind(event) }))
    return paginate(items, page, 25)
  })
}

const mappingSchema = z.object({
  rows: z.array(
    z.object({
      id: z.string().trim().min(1),
      accountName: z.string().trim().min(2, "Enter an account.").max(80),
      taxRateName: z.string().trim().min(2, "Enter a tax rate.").max(80),
      trackingCategory: z.string().trim().min(2, "Enter a tracking category.").max(80),
    })
  ),
})

export function getXeroMappings() {
  return request(() => {
    requireCapability("integrations.view")
    return getDb().xeroMappings
  })
}

export function saveXeroMappings(input: { rows: { id: string; accountName: string; taxRateName: string; trackingCategory: string }[] }) {
  return request(() => {
    const session = requireCapability("integrations.view")
    const data = parseInput(mappingSchema, input)
    const db = getDb()
    data.rows.forEach((row) => {
      const mapping = db.xeroMappings.find((candidate) => candidate.id === row.id)
      if (!mapping) notFound("Xero mapping")
      mapping.accountName = row.accountName
      mapping.taxRateName = row.taxRateName
      mapping.trackingCategory = row.trackingCategory
    })
    recordAudit(session, {
      action: "xero.mapping",
      entityType: "xero_mapping",
      entityId: "xero",
      summary: "Updated Xero mapping placeholders.",
    })
    return db.xeroMappings
  })
}
