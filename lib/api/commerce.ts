import { apiGet } from "@/lib/api/http"
import type { Id, Membership, MembershipPlan, PackagePass, PackageProduct, Payment, PaymentMethod, WalletEntry } from "@/lib/types"

export type PackagePassView = PackagePass & { product: PackageProduct | null; dogNames: string[] }
export type MembershipView = Membership & { plan: MembershipPlan | null; dogNames: string[] }

export function listPaymentMethods(clientId: Id) {
  return apiGet<PaymentMethod[]>(`/api/v1/commerce/payment-methods/${clientId}`)
}

export function listClientPayments(clientId: Id) {
  return apiGet<Payment[]>(`/api/v1/commerce/payments/${clientId}`)
}

export function listPackagePasses(clientId: Id) {
  return apiGet<PackagePassView[]>(`/api/v1/commerce/packages/${clientId}`)
}

export function listMemberships(clientId: Id) {
  return apiGet<MembershipView[]>(`/api/v1/commerce/memberships/${clientId}`)
}

export function getWallet(clientId: Id) {
  return apiGet<{ balanceCents: number; entries: WalletEntry[] }>(`/api/v1/commerce/wallet/${clientId}`)
}

export function listGiftCards() {
  return apiGet("/api/v1/admin/gift-cards")
}
