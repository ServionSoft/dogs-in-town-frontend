import { apiGet, apiSend } from "@/lib/api/http"
import { readSession, writeSession } from "@/lib/session"
import type { Id, Session, StaffUser } from "@/lib/types"

export type DemoClientAccount = {
  id: Id
  name: string
  email: string
  homeSiteId: Id
  dogNames: string[]
  hasPortalAccount: boolean
}

export async function listDemoAccounts() {
  return { staff: [] as StaffUser[], clients: [] as DemoClientAccount[] }
}

export function startSession(_kind: "client" | "staff", _userId: Id): Session {
  const session = readSession()
  if (!session) throw new Error("Sign in to continue.")
  return session
}

export async function signInAsStaff(_userId: Id): Promise<Session> {
  throw new Error("Use staff email and password to sign in.")
}

export async function signInAsClient(_clientId: Id): Promise<Session> {
  throw new Error("Use the client email and password to sign in.")
}

export function setActiveSite(siteId: Id) {
  const session = readSession()
  if (!session || !session.siteIds.includes(siteId)) return
  writeSession({ ...session, activeSiteId: siteId })
}

export async function startLoginOnBehalf(clientId: Id, reason: string) {
  const result = await apiSend<{ clientName: string; clientId: string }>("/api/v1/auth/login-on-behalf", "POST", {
    clientId,
    reason,
  })
  const session = readSession()
  if (session) writeSession({ ...session, impersonatingClientId: clientId })
  return { clientName: result.clientName }
}

export async function endLoginOnBehalf() {
  const result = await apiSend<{ clientId: string }>("/api/v1/auth/login-on-behalf/end", "POST")
  const session = readSession()
  if (session) writeSession({ ...session, impersonatingClientId: null })
  return result
}

export async function signOut() {
  try {
    await apiSend("/api/v1/auth/logout", "POST")
  } catch {
    // Local sign-out still proceeds if the session is already invalid.
  }
  writeSession(null)
}

export function refreshSessionFromServer() {
  return apiGet<Session>("/api/v1/auth/session")
}
