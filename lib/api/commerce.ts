import { request } from "@/lib/api/client"
import { walletBalance } from "@/lib/api/clients"
import {
  assertClientAccess,
  requireCapability,
  requireSession,
} from "@/lib/api/guards"
import { getDb } from "@/lib/mock/db"
import type {
  Id,
  Membership,
  MembershipPlan,
  PackagePass,
  PackageProduct,
} from "@/lib/types"

export type PackagePassView = PackagePass & { product: PackageProduct | null; dogNames: string[] }
export type MembershipView = Membership & { plan: MembershipPlan | null; dogNames: string[] }

function dogNames(dogIds: Id[]) {
  const db = getDb()
  return dogIds.map((id) => db.dogs.find((dog) => dog.id === id)?.name ?? "Unknown dog")
}

export function listPaymentMethods(clientId: Id) {
  return request(() => {
    assertClientAccess(requireSession(), clientId)
    return getDb().paymentMethods.filter((method) => method.clientId === clientId)
  })
}

export function listClientPayments(clientId: Id) {
  return request(() => {
    assertClientAccess(requireSession(), clientId)
    return getDb()
      .payments.filter((payment) => payment.clientId === clientId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  })
}

export function listPackagePasses(clientId: Id) {
  return request((): PackagePassView[] => {
    assertClientAccess(requireSession(), clientId)
    const db = getDb()
    return db.packagePasses
      .filter((pass) => pass.clientId === clientId)
      .map((pass) => ({
        ...pass,
        product: db.packageProducts.find((product) => product.id === pass.productId) ?? null,
        dogNames: dogNames(pass.dogIds),
      }))
  })
}

export function listMemberships(clientId: Id) {
  return request((): MembershipView[] => {
    assertClientAccess(requireSession(), clientId)
    const db = getDb()
    return db.memberships
      .filter((membership) => membership.clientId === clientId)
      .map((membership) => ({
        ...membership,
        plan: db.membershipPlans.find((plan) => plan.id === membership.planId) ?? null,
        dogNames: dogNames(membership.dogIds),
      }))
  })
}

export function getWallet(clientId: Id) {
  return request(() => {
    assertClientAccess(requireSession(), clientId)
    const db = getDb()
    return {
      balanceCents: walletBalance(db, clientId),
      entries: db.walletEntries
        .filter((entry) => entry.clientId === clientId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    }
  })
}

export function listGiftCards() {
  return request(() => {
    requireCapability("catalogue.manage")
    return getDb().giftCards
  })
}
