import { recordAudit } from "@/lib/api/audit"
import { requireCapability } from "@/lib/api/guards"
import { saveCatalogue } from "@/lib/mock/db"
import type { Capability } from "@/lib/permissions"
import type { AuditAction, Id, Session } from "@/lib/types"

export function beginAdmin(capability: Capability) {
  return requireCapability(capability)
}

export function commitAdmin(session: Session, action: AuditAction, entityType: string, entityId: Id, summary: string) {
  saveCatalogue()
  recordAudit(session, { action, entityType, entityId, summary })
}
