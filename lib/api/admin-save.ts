import type { Capability } from "@/lib/permissions"
import type { Id, Session } from "@/lib/types"
import { requireCapability } from "@/lib/api/guards"

export function beginAdmin(capability: Capability) {
  return requireCapability(capability)
}

export function commitAdmin(
  _session: Session,
  _action: string,
  _entityType: string,
  _entityId: Id,
  _summary: string
) {
  return
}
