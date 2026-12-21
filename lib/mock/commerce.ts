import { addDays, addMonths, MOCK_TODAY, sydneyDateTime, weekday } from "@/lib/mock/dates"
import type { PeopleData } from "@/lib/mock/people"
import { MEMBERSHIP_PLANS, PACKAGE_PRODUCTS } from "@/lib/mock/products"
import type { Random } from "@/lib/mock/random"
import type {
  Approval,
  Dog,
  GiftCard,
  Membership,
  MembershipStatus,
  PackagePass,
  WalletEntry,
} from "@/lib/types"

export type CommerceData = {
  packagePasses: PackagePass[]
  memberships: Membership[]
  walletEntries: WalletEntry[]
  giftCards: GiftCard[]
  approvals: Approval[]
}

function code(random: Random, prefix: string) {
  return `${prefix}-${random.digits(4)}-${random.digits(4)}`
}

export function generateCommerce(random: Random, people: PeopleData): CommerceData {
  const passedDogsByClient = new Map<string, Dog[]>()
  for (const dog of people.dogs) {
    if (dog.introStatus !== "passed") continue
    passedDogsByClient.set(dog.clientId, [...(passedDogsByClient.get(dog.clientId) ?? []), dog])
  }
  const eligibleClientIds = [...passedDogsByClient.keys()]
  const [packageClientIds, membershipClientIds] = [
    eligibleClientIds.filter((_, index) => index % 3 === 0),
    eligibleClientIds.filter((_, index) => index % 3 === 1).slice(0, 9),
  ]

  const packagePasses: PackagePass[] = packageClientIds.map((clientId, index) => {
    const dogs = passedDogsByClient.get(clientId) ?? []
    const twoDogs = dogs.length >= 2 && random.chance(0.5)
    const canAdventure = dogs.every((dog) => dog.weightKg > 16)
    const candidates = PACKAGE_PRODUCTS.filter(
      (product) =>
        product.dogCount === (twoDogs ? 2 : 1) &&
        (canAdventure || !product.includesAdventure)
    )
    const product = random.pick(candidates)
    const purchasedDaysAgo =
      index % 5 === 0 ? product.validityMonths * 31 + 5 : random.int(2, product.validityMonths * 25)
    const purchasedDate = addDays(MOCK_TODAY, -purchasedDaysAgo)
    const expiresDate = addMonths(purchasedDate, product.validityMonths)
    const visitsUsed = Math.min(product.visits, random.int(0, product.visits))
    const expired = expiresDate < MOCK_TODAY

    return {
      id: `pass-${String(index + 1).padStart(3, "0")}`,
      clientId,
      dogIds: dogs.slice(0, product.dogCount).map((dog) => dog.id),
      productId: product.id,
      code: code(random, "PKG"),
      visitsTotal: product.visits,
      visitsUsed,
      purchasedAt: sydneyDateTime(purchasedDate, 11),
      expiresAt: sydneyDateTime(expiresDate, 23, 59),
      status: visitsUsed >= product.visits ? "used_up" : expired ? "expired" : "active",
    }
  })

  const membershipStatuses: MembershipStatus[] = [
    "active", "active", "active", "active", "active",
    "paused", "pause_requested", "payment_failed", "cancelled",
  ]

  const memberships: Membership[] = membershipClientIds.map((clientId, index) => {
    const dogs = passedDogsByClient.get(clientId) ?? []
    const canAdventure = dogs[0] ? dogs[0].weightKg > 16 : false
    const plans = MEMBERSHIP_PLANS.filter(
      (plan) =>
        plan.visitsPerWeek <= 4 &&
        (canAdventure || !plan.planType.includes("adventure"))
    )
    const plan = random.pick(plans)
    const joinedDate = addDays(MOCK_TODAY, -random.int(20, 400))
    const status = membershipStatuses[index % membershipStatuses.length]
    const resetWeekday = weekday(joinedDate)
    const daysUntilReset = (resetWeekday - weekday(MOCK_TODAY) + 7) % 7 || 7

    return {
      id: `membership-${String(index + 1).padStart(3, "0")}`,
      clientId,
      dogIds: [dogs[0].id],
      planId: plan.id,
      code: code(random, "MEM"),
      joinedAt: sydneyDateTime(joinedDate, 10),
      resetWeekday,
      visitsUsedThisWeek: status === "active" ? random.int(0, plan.visitsPerWeek) : 0,
      status,
      nextChargeAt:
        status === "cancelled" || status === "paused"
          ? null
          : sydneyDateTime(addDays(MOCK_TODAY, daysUntilReset), 6),
      pauseRequest:
        status === "pause_requested" || status === "paused"
          ? {
              from: addDays(MOCK_TODAY, status === "paused" ? -7 : 5),
              to: addDays(MOCK_TODAY, status === "paused" ? 14 : 26),
              reason: status === "paused" ? "Surgery recovery" : "Overseas travel",
              proofFileName: status === "paused" ? "vet-letter.pdf" : "flight-itinerary.pdf",
            }
          : null,
    }
  })

  const walletEntries: WalletEntry[] = []
  const creditClientIds = random.sample(people.clients, 15).map((client) => client.id)
  creditClientIds.forEach((clientId, index) => {
    const dog = people.dogs.find((candidate) => candidate.clientId === clientId)
    const amountCents = random.pick([2000, 3000, 4500, 6000, 7800, 10000, 15000])
    walletEntries.push({
      id: `wallet-${walletEntries.length + 1}`,
      clientId,
      type: "migrated_credit",
      amountCents,
      reason: `Migrated from Acuity credit package${dog ? ` (${dog.name})` : ""}`,
      bookingId: null,
      createdBy: "system",
      createdAt: sydneyDateTime(addDays(MOCK_TODAY, -60), 9),
    })
    if (index % 3 === 0) {
      walletEntries.push({
        id: `wallet-${walletEntries.length + 1}`,
        clientId,
        type: "redeemed",
        amountCents: -Math.min(amountCents, 3000),
        reason: "Applied at checkout",
        bookingId: null,
        createdBy: clientId,
        createdAt: sydneyDateTime(addDays(MOCK_TODAY, -random.int(5, 40)), 14),
      })
    }
  })

  const giftCards: GiftCard[] = Array.from({ length: 6 }, (_, index) => {
    const amountCents = [5000, 10000, 15000][index % 3]
    const redeemer = index < 3 ? random.pick(people.clients) : null
    const purchaser = random.pick(people.clients)
    if (redeemer) {
      walletEntries.push({
        id: `wallet-${walletEntries.length + 1}`,
        clientId: redeemer.id,
        type: "gift_card_loaded",
        amountCents,
        reason: `Gift card GC-${1000 + index} loaded`,
        bookingId: null,
        createdBy: redeemer.id,
        createdAt: sydneyDateTime(addDays(MOCK_TODAY, -random.int(3, 30)), 12),
      })
    }
    return {
      id: `giftcard-${index + 1}`,
      code: `GC-${1000 + index}-${random.digits(4)}`,
      amountCents,
      balanceCents: redeemer ? 0 : amountCents,
      purchaserClientId: purchaser.id,
      purchaserName: `${purchaser.firstName} ${purchaser.lastName}`,
      purchaserEmail: purchaser.email,
      recipientName: redeemer ? `${redeemer.firstName} ${redeemer.lastName}` : "Friend of the pack",
      recipientEmail: redeemer ? redeemer.email : `recipient${index}@example.com`,
      message: "",
      redeemedByClientId: redeemer?.id ?? null,
      createdAt: sydneyDateTime(addDays(MOCK_TODAY, -random.int(10, 90)), 15),
    }
  })

  const clientSite = new Map(people.clients.map((client) => [client.id, client.homeSiteId]))
  const approvals: Approval[] = [
    ...memberships
      .filter((membership) => membership.status === "pause_requested" && membership.pauseRequest)
      .map((membership, index) => ({
        id: `approval-${index + 1}`,
        type: "membership_pause" as const,
        clientId: membership.clientId,
        siteId: clientSite.get(membership.clientId) ?? "alexandria",
        referenceId: membership.id,
        reason: membership.pauseRequest?.reason ?? "",
        proofFileName: membership.pauseRequest?.proofFileName ?? "",
        status: "pending" as const,
        requestedAt: sydneyDateTime(addDays(MOCK_TODAY, -2), 16),
        decidedBy: null,
        decidedAt: null,
      })),
    ...packagePasses
      .filter((pass) => pass.status === "expired")
      .slice(0, 2)
      .map((pass, index) => ({
        id: `approval-pkg-${index + 1}`,
        type: "package_extension" as const,
        clientId: pass.clientId,
        siteId: clientSite.get(pass.clientId) ?? "alexandria",
        referenceId: pass.id,
        reason: "Dog was unwell for two weeks",
        proofFileName: "vet-certificate.pdf",
        status: "pending" as const,
        requestedAt: sydneyDateTime(addDays(MOCK_TODAY, -1), 10),
        decidedBy: null,
        decidedAt: null,
      })),
  ]

  return { packagePasses, memberships, walletEntries, giftCards, approvals }
}
