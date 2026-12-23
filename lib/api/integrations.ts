import { ApiError } from "@/lib/api/client"
import { apiGet, apiSend } from "@/lib/api/http"
import type { Id, Integration, IntegrationProvider, Paginated, SyncEvent, XeroMapping } from "@/lib/types"

const PROVIDERS = new Set<IntegrationProvider>([
  "acuity",
  "stripe",
  "xero",
  "lightspeed",
  "shopify",
  "mailchimp",
  "analytics",
  "deputy",
])

export function exceptionKind(event: Pick<SyncEvent, "provider">) {
  if (event.provider === "lightspeed") return "Unmatched POS payment"
  if (event.provider === "xero") return "Xero posting"
  return "Failed webhook"
}

export function isIntegrationProvider(value: string): value is IntegrationProvider {
  return PROVIDERS.has(value as IntegrationProvider)
}

export function getIntegration(provider: string) {
  return apiGet<Integration & { connection: { label: string; value: string }[] }>(`/api/v1/admin/integrations/${provider}`)
}

export function retrySyncEvent(eventId: Id) {
  return apiSend(`/api/v1/admin/sync-events/${eventId}/retry`, "POST")
}

export function resolveSyncEvent(_eventId: Id): Promise<never> {
  throw new ApiError("INTEGRATION_PENDING", "Sync resolution stays pending until the provider is connected.")
}

export function listSyncExceptions(page = 1) {
  return apiGet<Paginated<SyncEvent & { kind?: string }>>(`/api/v1/admin/sync-events?page=${page}&open=true`)
}

export function getXeroMappings() {
  return apiGet<XeroMapping[]>("/api/v1/admin/xero-mappings")
}

export function saveXeroMappings(input: { rows: { id: string; accountName: string; taxRateName: string; trackingCategory: string }[] }) {
  return apiSend<{ saved: true }>("/api/v1/admin/xero-mappings", "PUT", input)
}
