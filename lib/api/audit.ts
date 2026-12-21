import { getDb } from "@/lib/mock/db"
import type { AuditAction, Id, Session } from "@/lib/types"

type AuditInput = {
  action: AuditAction
  entityType: string
  entityId: Id
  summary: string
}

export function recordAudit(session: Session, input: AuditInput) {
  const db = getDb()
  db.auditLogs.unshift({
    id: `audit-live-${Date.now()}-${db.auditLogs.length}`,
    actorId: session.userId,
    actorRole: session.role,
    siteId: session.activeSiteId,
    createdAt: new Date().toISOString(),
    ...input,
  })
}
