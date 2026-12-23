import { apiGet } from "@/lib/api/http"
import type {
  Approval,
  ApprovalStatus,
  AuditAction,
  AuditLog,
  Id,
  Integration,
  IntegrationProvider,
  Paginated,
  StaffUser,
  SyncEvent,
  SyncEventStatus,
} from "@/lib/types"

export type ApprovalListItem = Approval & { clientName: string }
export type AuditLogItem = AuditLog & { actorName: string }
export type AuditFilters = {
  actors: { id: Id; name: string }[]
  sites: { id: Id; name: string }[]
  entityTypes: string[]
}

export function listApprovals(options: { status?: ApprovalStatus } = {}) {
  return apiGet<ApprovalListItem[]>(`/api/v1/admin/approvals${options.status ? `?status=${options.status}` : ""}`)
}

export function listStaffUsers() {
  return apiGet<StaffUser[]>("/api/v1/admin/staff")
}

export function listIntegrations() {
  return apiGet<Integration[]>("/api/v1/admin/integrations")
}

export function listSyncEvents(
  options: { provider?: IntegrationProvider; status?: SyncEventStatus; page?: number } = {}
) {
  const params = new URLSearchParams()
  if (options.provider) params.set("provider", options.provider)
  if (options.status) params.set("status", options.status)
  if (options.page) params.set("page", String(options.page))
  const query = params.toString()
  return apiGet<Paginated<SyncEvent>>(`/api/v1/admin/sync-events${query ? `?${query}` : ""}`)
}

export function listAuditFilters() {
  return apiGet<AuditFilters>("/api/v1/admin/audit/filters")
}

export function listAuditLogs(
  options: {
    action?: AuditAction
    actorId?: Id
    siteId?: Id
    entityType?: string
    from?: string
    to?: string
    page?: number
    all?: boolean
  } = {}
) {
  const params = new URLSearchParams()
  if (options.action) params.set("action", options.action)
  if (options.actorId) params.set("actorId", options.actorId)
  if (options.siteId) params.set("siteId", options.siteId)
  if (options.entityType) params.set("entityType", options.entityType)
  if (options.from) params.set("from", options.from)
  if (options.to) params.set("to", options.to)
  if (options.page) params.set("page", String(options.page))
  if (options.all) params.set("all", "true")
  const query = params.toString()
  return apiGet<Paginated<AuditLogItem>>(`/api/v1/admin/audit${query ? `?${query}` : ""}`)
}
