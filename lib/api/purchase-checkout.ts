import { apiGet } from "@/lib/api/http"
import type { SavedCard } from "@/lib/api/card-payments"
import { getMyAccount } from "@/lib/api/clients"
import { listMyDogs } from "@/lib/api/dogs"
import { getMembershipCatalogue, getPackageCatalogue, listGiftCardProducts } from "@/lib/api/catalogue"
import { readSession } from "@/lib/session"
import { dogEligibility, type DogEligibility } from "@/lib/booking/eligibility"
import { todaySydney } from "@/lib/format"
import { membershipStartDates } from "@/lib/purchases/rules"
import type { Dog, GiftCardProduct, Id, IsoDate, MembershipPlan, PackageProduct, PurchaseKind } from "@/lib/types"

export type DogOption = { dog: Dog; eligibility: DogEligibility }
export type PackageCheckout = { product: PackageProduct; dogs: DogOption[]; rules: string[]; savedCards: SavedCard[] }
export type MembershipCheckout = {
  plan: MembershipPlan
  planLabel: string
  dogs: DogOption[]
  startDates: IsoDate[]
  rules: string[]
  savedCards: SavedCard[]
}
export type GiftCardCheckout = {
  products: GiftCardProduct[]
  purchaser: { name: string; email: string } | null
  savedCards: SavedCard[]
}
export type PurchaseReceipt = {
  id: Id
  kind: PurchaseKind
  title: string
  code: string
  amountCents: number
  createdAt: string
  status?: string
  details: { label: string; value: string }[]
  howToUse: string[]
}

export async function getPackageCheckout(productId: Id) {
  const catalogue = await getPackageCatalogue()
  const product = catalogue.products.find((item) => item.id === productId)
  if (!product) throw new Error("Package not found.")
  const dogs = await listMyDogs()
  return {
    product,
    dogs: dogs.map((dog) => ({
      dog,
      eligibility: dogEligibility(
        { requiresIntro: true, newClientsOnly: false, minWeightKg: null, serviceLine: "playcare" } as never,
        dog,
        todaySydney()
      ),
    })),
    rules: catalogue.rules,
    savedCards: [],
  }
}

export async function getMembershipCheckout(planId: Id) {
  const catalogue = await getMembershipCatalogue()
  const plan = catalogue.plans.find((item) => item.id === planId)
  if (!plan) throw new Error("Membership not found.")
  const dogs = await listMyDogs()
  return {
    plan,
    planLabel: catalogue.planLabels[plan.planType] ?? plan.name,
    dogs: dogs.map((dog) => ({
      dog,
      eligibility: dogEligibility(
        { requiresIntro: true, newClientsOnly: false, minWeightKg: null, serviceLine: "playcare" } as never,
        dog,
        todaySydney()
      ),
    })),
    startDates: membershipStartDates(todaySydney()),
    rules: catalogue.rules,
    savedCards: [],
  }
}

export async function getGiftCardCheckout() {
  const session = readSession()
  let purchaser: GiftCardCheckout["purchaser"] = null
  if (session && (session.role === "client" || session.impersonatingClientId)) {
    try {
      const overview = await getMyAccount()
      purchaser = { name: `${overview.client.firstName} ${overview.client.lastName}`, email: overview.client.email }
    } catch {
      purchaser = null
    }
  }
  return { products: await listGiftCardProducts(), purchaser, savedCards: [] as SavedCard[] }
}

export function getPurchaseReceipt(purchaseId: Id, guestToken?: string | null) {
  const query = guestToken ? `?guest=${encodeURIComponent(guestToken)}` : ""
  return apiGet<PurchaseReceipt>(`/api/v1/commerce/purchases/${purchaseId}${query}`)
}
