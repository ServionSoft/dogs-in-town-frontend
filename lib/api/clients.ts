import { notFound, paginate, request } from "@/lib/api/client"
import {
  accessibleSiteIds,
  assertClientAccess,
  assertSiteAccess,
  effectiveClientId,
  requireCapability,
  requireSession,
} from "@/lib/api/guards"
import { getDb, type MockDb } from "@/lib/mock/db"
import type { Client, Dog, Id } from "@/lib/types"

export type ClientListItem = {
  id: Id
  name: string
  email: string
  phone: string
  homeSiteId: Id
  dogNames: string[]
  hasFlags: boolean
  hasCardOnFile: boolean
}

export type ClientOverview = {
  client: Client
  dogs: Dog[]
  walletBalanceCents: number
  hasCardOnFile: boolean
  activePassCount: number
  membershipStatus: string | null
}

export function walletBalance(db: MockDb, clientId: Id) {
  return db.walletEntries
    .filter((entry) => entry.clientId === clientId)
    .reduce((sum, entry) => sum + entry.amountCents, 0)
}

function toOverview(db: MockDb, client: Client): ClientOverview {
  const membership = db.memberships.find(
    (candidate) => candidate.clientId === client.id && candidate.status !== "cancelled"
  )
  return {
    client,
    dogs: db.dogs.filter((dog) => dog.clientId === client.id),
    walletBalanceCents: walletBalance(db, client.id),
    hasCardOnFile: db.paymentMethods.some((method) => method.clientId === client.id),
    activePassCount: db.packagePasses.filter(
      (pass) => pass.clientId === client.id && pass.status === "active"
    ).length,
    membershipStatus: membership?.status ?? null,
  }
}

/** The signed-in client (or the client being viewed through Login On Behalf). */
export function getMyAccount() {
  return request(() => {
    const session = requireSession()
    const db = getDb()
    const clientId = effectiveClientId(session)
    const client = db.clients.find((candidate) => candidate.id === clientId)
    if (!client) notFound("Account")
    return toOverview(db, client)
  })
}

export function searchClients(options: { query?: string; siteId?: Id; page?: number; pageSize?: number } = {}) {
  return request(() => {
    const session = requireCapability("clients.view")
    const allowed = new Set(accessibleSiteIds(session))
    if (options.siteId) assertSiteAccess(session, options.siteId)
    const db = getDb()
    const query = options.query?.trim().toLowerCase() ?? ""
    const items: ClientListItem[] = db.clients
      .filter((client) => allowed.has(client.homeSiteId))
      .filter((client) => !options.siteId || client.homeSiteId === options.siteId)
      .map((client) => {
        const dogs = db.dogs.filter((dog) => dog.clientId === client.id)
        return {
          id: client.id,
          name: `${client.firstName} ${client.lastName}`,
          email: client.email,
          phone: client.phone,
          homeSiteId: client.homeSiteId,
          dogNames: dogs.map((dog) => dog.name),
          hasFlags: dogs.some((dog) => dog.flags.length > 0),
          hasCardOnFile: db.paymentMethods.some((method) => method.clientId === client.id),
        }
      })
      .filter((item) => {
        if (!query) return true
        return [item.name, item.email, item.phone, ...item.dogNames]
          .join(" ")
          .toLowerCase()
          .includes(query)
      })
      .sort((a, b) => a.name.localeCompare(b.name))
    return paginate(items, options.page, options.pageSize ?? 20)
  })
}

export function getClientOverview(clientId: Id) {
  return request(() => {
    const session = requireSession()
    assertClientAccess(session, clientId)
    const db = getDb()
    const client = db.clients.find((candidate) => candidate.id === clientId)
    if (!client) notFound("Client")
    return toOverview(db, client)
  })
}

export function getDog(dogId: Id) {
  return request(() => {
    const session = requireSession()
    const db = getDb()
    const dog = db.dogs.find((candidate) => candidate.id === dogId)
    if (!dog) notFound("Dog")
    assertClientAccess(session, dog.clientId)
    return dog
  })
}
