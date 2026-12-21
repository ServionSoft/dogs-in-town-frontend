import { notFound, request } from "@/lib/api/client"
import { bookingListView, toBookingSummary, type BookingSummary } from "@/lib/api/bookings"
import { walletBalance } from "@/lib/api/clients"
import { effectiveClientId, requireSession } from "@/lib/api/guards"
import { bookingOutstandingCents } from "@/lib/booking-math"
import { addDays } from "@/lib/dates"
import { formatMoney, todaySydney, toSydneyDate } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import type { Id, IsoDateTime } from "@/lib/types"

const PASS_EXPIRY_WARNING_DAYS = 30

export type PassSummary = {
  id: Id
  name: string
  visitsLeft: number
  visitsTotal: number
  expiresAt: string
}

export type AccountAlert = {
  title: string
  description: string
  href: string
}

export type AccountDashboard = {
  firstName: string
  nextBooking: BookingSummary | null
  passes: PassSummary[]
  walletBalanceCents: number
  membership: { name: string; status: string } | null
  giftCards: { id: Id; code: string; balanceCents: number }[]
  alerts: AccountAlert[]
}

export function getAccountDashboard() {
  return request((): AccountDashboard => {
    const clientId = effectiveClientId(requireSession())
    const db = getDb()
    const client = db.clients.find((candidate) => candidate.id === clientId)
    if (!client) notFound("Account")

    const bookings = db.bookings.filter((booking) => booking.clientId === clientId)
    const next = bookings
      .filter((booking) => bookingListView(booking) === "upcoming")
      .sort((a, b) => a.startAt.localeCompare(b.startAt))[0]
    const unpaid = bookings.filter((booking) => bookingOutstandingCents(booking, db.payments) > 0)
    const today = todaySydney()
    const expiryCutoff = addDays(today, PASS_EXPIRY_WARNING_DAYS)
    const expiring = db.packagePasses.filter((pass) => {
      const visitsLeft = pass.visitsTotal - pass.visitsUsed
      return (
        pass.clientId === clientId &&
        pass.status === "active" &&
        visitsLeft > 0 &&
        toSydneyDate(pass.expiresAt) <= expiryCutoff
      )
    })

    const alerts: AccountAlert[] = []
    if (unpaid.length > 0) {
      const cents = unpaid.reduce((sum, booking) => sum + bookingOutstandingCents(booking, db.payments), 0)
      alerts.push({
        title: unpaid.length === 1 ? "Balance to pay" : `${unpaid.length} balances to pay`,
        description: `${formatMoney(cents)} is still outstanding.`,
        href: unpaid.length === 1 ? `/account/bookings/${unpaid[0].id}` : "/account/bookings",
      })
    }
    expiring.forEach((pass) => {
      const product = db.packageProducts.find((candidate) => candidate.id === pass.productId)
      alerts.push({
        title: "Package expiring",
        description: `${product?.name ?? "A package"} runs out on ${toSydneyDate(pass.expiresAt)}.`,
        href: "/account/packages",
      })
    })

    return {
      firstName: client.firstName,
      nextBooking: next ? toBookingSummary(db, next) : null,
      passes: db.packagePasses
        .filter((pass) => pass.clientId === clientId && pass.status === "active")
        .map((pass) => ({
          id: pass.id,
          name: db.packageProducts.find((product) => product.id === pass.productId)?.name ?? "Package",
          visitsLeft: pass.visitsTotal - pass.visitsUsed,
          visitsTotal: pass.visitsTotal,
          expiresAt: pass.expiresAt,
        })),
      walletBalanceCents: walletBalance(db, clientId),
      membership: (() => {
        const membership = db.memberships.find((item) => item.clientId === clientId && item.status !== "cancelled")
        if (!membership) return null
        return {
          name: db.membershipPlans.find((plan) => plan.id === membership.planId)?.name ?? "Membership",
          status: membership.status,
        }
      })(),
      giftCards: db.giftCards
        .filter((card) => card.redeemedByClientId === clientId || card.purchaserClientId === clientId)
        .map((card) => ({ id: card.id, code: card.code, balanceCents: card.balanceCents })),
      alerts,
    }
  })
}

export type PackageRedemption = { bookingId: Id; reference: string; dogName: string; startAt: IsoDateTime }

export type MyPackage = {
  id: Id
  name: string
  code: string
  status: "active" | "expired" | "used_up"
  visitsLeft: number
  visitsTotal: number
  expiresAt: IsoDateTime
  dogNames: string[]
  redemptions: PackageRedemption[]
}

export function getMyPackages() {
  return request((): MyPackage[] => {
    const clientId = effectiveClientId(requireSession())
    const db = getDb()
    return db.packagePasses
      .filter((pass) => pass.clientId === clientId)
      .map((pass) => ({
        id: pass.id,
        name: db.packageProducts.find((product) => product.id === pass.productId)?.name ?? "Package",
        code: pass.code,
        status: pass.status,
        visitsLeft: pass.visitsTotal - pass.visitsUsed,
        visitsTotal: pass.visitsTotal,
        expiresAt: pass.expiresAt,
        dogNames: pass.dogIds.map((dogId) => db.dogs.find((dog) => dog.id === dogId)?.name ?? "Unknown dog"),
        redemptions: db.bookings
          .filter((booking) => booking.passRedemptionId === pass.id && booking.clientId === clientId)
          .map((booking) => ({
            bookingId: booking.id,
            reference: booking.reference,
            dogName: booking.dogId
              ? (db.dogs.find((dog) => dog.id === booking.dogId)?.name ?? "Unknown dog")
              : `${booking.attendees} people`,
            startAt: booking.startAt,
          }))
          .sort((a, b) => b.startAt.localeCompare(a.startAt)),
      }))
  })
}
