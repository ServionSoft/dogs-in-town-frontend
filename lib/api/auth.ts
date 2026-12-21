import { recordAudit } from "@/lib/api/audit"
import { ApiError, notFound, parseInput, request } from "@/lib/api/client"
import { assertSiteAccess, requireCapability, requireSession } from "@/lib/api/guards"
import { findCredential } from "@/lib/mock/credentials"
import { getDb } from "@/lib/mock/db"
import { readSession, writeSession } from "@/lib/session"
import type { Id, Session } from "@/lib/types"
import { behalfReasonSchema } from "@/lib/validation/staff-ops"

export type DemoClientAccount = {
  id: Id
  name: string
  email: string
  homeSiteId: Id
  dogNames: string[]
  hasPortalAccount: boolean
}

/** Dev-only account list for the role switcher; removed when real auth is wired. */
export function listDemoAccounts() {
  return request(() => {
    const db = getDb()
    const clients: DemoClientAccount[] = db.clients.slice(0, 12).map((client) => ({
      id: client.id,
      name: `${client.firstName} ${client.lastName}`,
      email: client.email,
      homeSiteId: client.homeSiteId,
      dogNames: db.dogs.filter((dog) => dog.clientId === client.id).map((dog) => dog.name),
      hasPortalAccount: findCredential(client.email)?.password != null,
    }))
    return { staff: db.staffUsers.filter((user) => user.active), clients }
  })
}

/** Builds and stores the session for a user id; used by every sign-in path. */
export function startSession(kind: "client" | "staff", userId: Id): Session {
  const db = getDb()
  let session: Session
  if (kind === "staff") {
    const user = db.staffUsers.find((candidate) => candidate.id === userId)
    if (!user) notFound("Staff user")
    if (!user.active) throw new ApiError("ACCOUNT_DISABLED", "This account has been disabled.")
    session = {
      userId: user.id,
      role: user.role,
      displayName: user.name,
      siteIds: user.siteIds,
      activeSiteId: user.siteIds[0] ?? null,
      impersonatingClientId: null,
    }
  } else {
    const client = db.clients.find((candidate) => candidate.id === userId)
    if (!client) notFound("Client")
    session = {
      userId: client.id,
      role: "client",
      displayName: `${client.firstName} ${client.lastName}`,
      siteIds: [client.homeSiteId],
      activeSiteId: client.homeSiteId,
      impersonatingClientId: null,
    }
  }
  writeSession(session)
  return session
}

export function signInAsStaff(userId: Id) {
  return request(() => startSession("staff", userId))
}

export function signInAsClient(clientId: Id) {
  return request(() => startSession("client", clientId))
}

export function setActiveSite(siteId: Id) {
  const session = readSession()
  if (!session || !session.siteIds.includes(siteId)) return
  writeSession({ ...session, activeSiteId: siteId })
}

export function startLoginOnBehalf(clientId: Id, reason: string) {
  return request(() => {
    const session = requireCapability("login_on_behalf")
    const { reason: note } = parseInput(behalfReasonSchema, { reason })
    const client = getDb().clients.find((candidate) => candidate.id === clientId)
    if (!client) notFound("Client")
    assertSiteAccess(session, client.homeSiteId)
    const name = `${client.firstName} ${client.lastName}`
    recordAudit(session, {
      action: "login_on_behalf.start",
      entityType: "client",
      entityId: client.id,
      summary: `Started acting on behalf of ${name}. Reason: ${note}`,
    })
    writeSession({ ...session, impersonatingClientId: client.id })
    return { clientName: name }
  })
}

export function endLoginOnBehalf() {
  return request(() => {
    const session = requireSession()
    const clientId = session.impersonatingClientId
    if (!clientId) throw new ApiError("NOT_IMPERSONATING", "You are not acting on behalf of a client.")
    recordAudit(session, {
      action: "login_on_behalf.end",
      entityType: "client",
      entityId: clientId,
      summary: "Ended Login On Behalf session",
    })
    writeSession({ ...session, impersonatingClientId: null })
    return { clientId }
  })
}

export function signOut() {
  writeSession(null)
}
