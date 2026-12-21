import { notFound, request } from "@/lib/api/client"
import { walletBalance } from "@/lib/api/clients"
import { assertSiteAccess, requireCapability } from "@/lib/api/guards"
import { can } from "@/lib/permissions"
import { getDb } from "@/lib/mock/db"
import type { Id } from "@/lib/types"

export type StaffClientFile = {
  id: Id
  name: string
  email: string
  phone: string
  notes: string
  address: string
  homeSiteName: string
  canImpersonate: boolean
  dogs: { id: Id; name: string; breed: string; introStatus: string; flags: string[] }[]
  bookings: { id: Id; reference: string; startAt: string; categoryName: string; status: string }[]
  passes: { id: Id; name: string; code: string; status: string; visitsLeft: number; expiresAt: string }[]
  memberships: { id: Id; name: string; code: string; status: string }[]
  walletBalanceCents: number
  cards: { brand: string; last4: string }[]
}

export function getStaffClient(clientId: Id) {
  return request((): StaffClientFile => {
    const session = requireCapability("clients.view")
    const db = getDb()
    const client = db.clients.find((candidate) => candidate.id === clientId)
    if (!client) notFound("Client")
    assertSiteAccess(session, client.homeSiteId)
    const site = db.sites.find((candidate) => candidate.id === client.homeSiteId)
    return {
      id: client.id,
      name: `${client.firstName} ${client.lastName}`,
      email: client.email,
      phone: client.phone,
      notes: client.notes,
      address: `${client.address.line1}, ${client.address.suburb} ${client.address.postcode}`,
      homeSiteName: site?.name ?? client.homeSiteId,
      canImpersonate: can(session.role, "login_on_behalf"),
      dogs: db.dogs
        .filter((dog) => dog.clientId === client.id)
        .map((dog) => ({
          id: dog.id,
          name: dog.name,
          breed: dog.breed,
          introStatus: dog.introStatus,
          flags: dog.flags.map((flag) => flag.label),
        })),
      bookings: db.bookings
        .filter((booking) => booking.clientId === client.id)
        .sort((a, b) => b.startAt.localeCompare(a.startAt))
        .slice(0, 8)
        .map((booking) => ({
          id: booking.id,
          reference: booking.reference,
          startAt: booking.startAt,
          categoryName: db.categories.find((category) => category.id === booking.categoryId)?.name ?? "Booking",
          status: booking.status,
        })),
      passes: db.packagePasses
        .filter((pass) => pass.clientId === client.id)
        .map((pass) => ({
          id: pass.id,
          name: db.packageProducts.find((product) => product.id === pass.productId)?.name ?? "Package",
          code: pass.code,
          status: pass.status,
          visitsLeft: Math.max(0, pass.visitsTotal - pass.visitsUsed),
          expiresAt: pass.expiresAt,
        })),
      memberships: db.memberships
        .filter((membership) => membership.clientId === client.id)
        .map((membership) => ({
          id: membership.id,
          name: db.membershipPlans.find((plan) => plan.id === membership.planId)?.name ?? "Membership",
          code: membership.code,
          status: membership.status,
        })),
      walletBalanceCents: walletBalance(db, client.id),
      cards: db.paymentMethods
        .filter((method) => method.clientId === client.id)
        .map((method) => ({ brand: method.brand, last4: method.last4 })),
    }
  })
}
