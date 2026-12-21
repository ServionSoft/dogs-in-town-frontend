import { ApiError, forbidden } from "@/lib/api/client"
import { getDb } from "@/lib/mock/db"
import { can, type Capability } from "@/lib/permissions"
import { readSession } from "@/lib/session"
import type { Id, Session } from "@/lib/types"

export function requireSession(): Session {
  const session = readSession()
  if (!session) throw new ApiError("UNAUTHENTICATED", "Please sign in to continue.")
  return session
}

export function requireCapability(capability: Capability): Session {
  const session = requireSession()
  if (!can(session.role, capability)) forbidden()
  return session
}

/** Sites a staff member may see; admins and all-site managers see every site. */
export function accessibleSiteIds(session: Session): Id[] {
  if (session.role === "admin") return getDb().sites.map((site) => site.id)
  return session.siteIds
}

export function assertSiteAccess(session: Session, siteId: Id) {
  if (!accessibleSiteIds(session).includes(siteId)) forbidden()
}

/** The client whose data a client-facing call acts on (self, or impersonated by staff). */
export function effectiveClientId(session: Session): Id {
  if (session.role === "client") return session.userId
  if (session.impersonatingClientId) return session.impersonatingClientId
  throw new ApiError("NO_CLIENT_CONTEXT", "This action needs a client account.")
}

export function assertClientAccess(session: Session, clientId: Id) {
  if (session.role === "client") {
    if (session.userId !== clientId) forbidden()
    return
  }
  if (session.impersonatingClientId === clientId) return
  if (!can(session.role, "clients.view")) forbidden()
}
