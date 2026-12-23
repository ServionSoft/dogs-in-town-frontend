import { apiGet } from "@/lib/api/http"
import type { Client, Dog, Id, Paginated } from "@/lib/types"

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

export function getMyAccount() {
  return apiGet<ClientOverview>("/api/v1/customers/me")
}

export function searchClients(options: { query?: string; siteId?: Id; page?: number; pageSize?: number } = {}) {
  const params = new URLSearchParams()
  if (options.query) params.set("query", options.query)
  if (options.siteId) params.set("siteId", options.siteId)
  if (options.page) params.set("page", String(options.page))
  if (options.pageSize) params.set("pageSize", String(options.pageSize))
  const query = params.toString()
  return apiGet<Paginated<ClientListItem>>(`/api/v1/customers${query ? `?${query}` : ""}`)
}

export function getClientOverview(clientId: Id) {
  return apiGet<ClientOverview>(`/api/v1/customers/${clientId}`)
}

export function getDog(dogId: Id) {
  return apiGet<Dog>(`/api/v1/dogs/${dogId}`)
}
