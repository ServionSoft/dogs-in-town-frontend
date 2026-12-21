import { paginate, parseInput, request } from "@/lib/api/client"
import { accessibleSiteIds, assertSiteAccess, requireCapability } from "@/lib/api/guards"
import { toSydneyDate } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import { z } from "zod"
import type {
  ApprovalStatus,
  AuditAction,
  Id,
  IntegrationProvider,
  SyncEventStatus,
} from "@/lib/types"

export function listApprovals(options: { status?: ApprovalStatus } = {}) {
  return request(() => {
    const session = requireCapability("approvals.decide")
    const sites = accessibleSiteIds(session)
    const db = getDb()
    return db.approvals
      .filter(
        (approval) =>
          sites.includes(approval.siteId) &&
          (!options.status || approval.status === options.status)
      )
      .map((approval) => {
        const client = db.clients.find((candidate) => candidate.id === approval.clientId)
        return {
          ...approval,
          clientName: client ? `${client.firstName} ${client.lastName}` : "Unknown client",
        }
      })
  })
}

export function listStaffUsers() {
  return request(() => {
    requireCapability("users.manage")
    return getDb().staffUsers
  })
}

export function listIntegrations() {
  return request(() => {
    requireCapability("integrations.view")
    return getDb().integrations
  })
}

export function listSyncEvents(
  options: { provider?: IntegrationProvider; status?: SyncEventStatus; page?: number } = {}
) {
  return request(() => {
    requireCapability("integrations.view")
    const items = getDb().syncEvents.filter(
      (event) =>
        (!options.provider || event.provider === options.provider) &&
        (!options.status || event.status === options.status)
    )
    return paginate(items, options.page, 25)
  })
}

const auditQuerySchema = z
  .object({
    action: z.string().optional(),
    actorId: z.string().optional(),
    siteId: z.string().optional(),
    entityType: z.string().optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    page: z.number().optional(),
    all: z.boolean().optional(),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, "The start date must be on or before the end date.")

export function listAuditFilters() {
  return request(() => {
    const session = requireCapability("audit.view")
    const sites = new Set(accessibleSiteIds(session))
    const db = getDb()
    const actors = new Map<string, string>()
    const entityTypes = new Set<string>()
    db.auditLogs.forEach((log) => {
      if (log.siteId !== null && !sites.has(log.siteId)) return
      actors.set(log.actorId, db.staffUsers.find((user) => user.id === log.actorId)?.name ?? log.actorId)
      entityTypes.add(log.entityType)
    })
    return {
      actors: [...actors].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
      sites: db.sites.filter((site) => sites.has(site.id)).map((site) => ({ id: site.id, name: site.name })),
      entityTypes: [...entityTypes].sort(),
    }
  })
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
  return request(() => {
    const session = requireCapability("audit.view")
    const query = parseInput(auditQuerySchema, options)
    if (query.siteId) assertSiteAccess(session, query.siteId)
    const sites = accessibleSiteIds(session)
    const db = getDb()
    const items = db.auditLogs
      .filter((log) => {
        const day = toSydneyDate(log.createdAt)
        return (
          (log.siteId === null || sites.includes(log.siteId)) &&
          (!query.action || log.action === query.action) &&
          (!query.actorId || log.actorId === query.actorId) &&
          (!query.siteId || log.siteId === query.siteId) &&
          (!query.entityType || log.entityType === query.entityType) &&
          (!query.from || day >= query.from) &&
          (!query.to || day <= query.to)
        )
      })
      .map((log) => ({
        ...log,
        actorName: db.staffUsers.find((user) => user.id === log.actorId)?.name ?? log.actorId,
      }))
    if (query.all) return { items, page: 1, pageSize: items.length, total: items.length }
    return paginate(items, query.page, 25)
  })
}
