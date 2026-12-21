import { ApiError, forbidden, notFound, parseInput, request } from "@/lib/api/client"
import { recordAudit } from "@/lib/api/audit"
import {
  AUTHENTICATION_FAILED_MESSAGE,
  createChallengeStore,
  declineReason,
  mockIntentId,
  needsAuthentication,
  nextPaymentId,
  resolveCard,
  savedCardsFor,
  type CardChoice,
  type SavedCard,
} from "@/lib/api/card-payments"
import { accessibleSiteIds, assertSiteAccess, requireCapability } from "@/lib/api/guards"
import { formatMoney } from "@/lib/format"
import { getDb, type MockDb } from "@/lib/mock/db"
import { can } from "@/lib/permissions"
import type { Client, Id, PaymentStatus, Session } from "@/lib/types"
import { customChargeSchema, type CustomChargeInput, type CustomChargeValues } from "@/lib/validation/custom-charge"

const CAPABILITY = "payments.custom_charge"

export type ChargeableClient = { id: Id; name: string; email: string; phone: string; homeSiteId: Id }

export type CustomChargeClient = ChargeableClient & { savedCards: SavedCard[] }

export type CustomChargeResult =
  | { outcome: "completed"; paymentId: Id; amountCents: number }
  | { outcome: "requires_action"; challengeId: string; amountCents: number }

export type CustomChargeRow = {
  id: Id
  createdAt: string
  clientName: string
  siteName: string
  staffName: string
  amountCents: number
  status: PaymentStatus
  reason: string
}

type PendingCustomCharge = { values: CustomChargeValues; staffId: Id }

const pendingCharges = createChallengeStore<PendingCustomCharge>("cus")

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

function clientName(client: Client) {
  return `${client.firstName} ${client.lastName}`
}

function toChargeable(client: Client): ChargeableClient {
  return { id: client.id, name: clientName(client), email: client.email, phone: client.phone, homeSiteId: client.homeSiteId }
}

/** Like the old /portal/getChargingUser: match email or name, at most 20 results. Any client can be charged. */
export function searchChargeableClients(query: string) {
  return request((): ChargeableClient[] => {
    requireCapability(CAPABILITY)
    const needle = query.trim().toLowerCase()
    if (needle.length < 2) return []
    return getDb()
      .clients.filter((client) => [client.email, client.firstName, client.lastName, clientName(client)].some((value) => value.toLowerCase().includes(needle)))
      .sort((a, b) => clientName(a).localeCompare(clientName(b)))
      .slice(0, 20)
      .map(toChargeable)
  })
}

export function getCustomChargeClient(clientId: Id) {
  return request((): CustomChargeClient => {
    requireCapability(CAPABILITY)
    const db = getDb()
    const client = db.clients.find((candidate) => candidate.id === clientId) ?? notFound("Client")
    return { ...toChargeable(client), savedCards: savedCardsFor(db, client.id) }
  })
}

/** Locations the signed-in staff member may charge for. */
export function listCustomChargeSites() {
  return request(() => {
    const session = requireCapability(CAPABILITY)
    const allowed = new Set(accessibleSiteIds(session))
    return getDb()
      .sites.filter((site) => allowed.has(site.id))
      .map((site) => ({ id: site.id, name: site.name }))
  })
}

function checkCharge(session: Session, db: MockDb, values: CustomChargeValues) {
  const client = db.clients.find((candidate) => candidate.id === values.clientId) ?? notFound("Client")
  const site = db.sites.find((candidate) => candidate.id === values.siteId) ?? notFound("Location")
  assertSiteAccess(session, site.id)
  const limit = db.rules.chargeLimitCents
  if (limit !== null && values.amount > limit && !can(session.role, "payments.approve_over_limit")) {
    fail("OVER_LIMIT", `This ${formatMoney(values.amount)} charge is over the ${formatMoney(limit)} staff limit. Ask a manager or admin.`)
  }
  return { client, site }
}

function record(
  db: MockDb,
  session: Session,
  values: CustomChargeValues,
  status: Extract<PaymentStatus, "succeeded" | "failed">,
  failureReason: string | null
) {
  const { client, site } = checkCharge(session, db, values)
  const payment = {
    id: nextPaymentId(db),
    clientId: client.id,
    bookingId: null,
    type: "custom" as const,
    status,
    channel: "back_office" as const,
    amountCents: values.amount,
    stripePaymentIntentId: mockIntentId(),
    createdBy: session.userId,
    createdAt: new Date().toISOString(),
    failureReason,
    note: values.reason,
    siteId: site.id,
  }
  db.payments.push(payment)
  recordAudit(session, {
    action: "payment.custom_charge",
    entityType: "payment",
    entityId: payment.id,
    summary:
      status === "succeeded"
        ? `Charged ${formatMoney(values.amount)} to ${clientName(client)} at ${site.name}. Reason: ${values.reason}`
        : `Custom charge of ${formatMoney(values.amount)} to ${clientName(client)} at ${site.name} was declined. Reason: ${values.reason}`,
  })
  return payment
}

/**
 * Charges any amount to any client, with a written reason, through the same mock card flow as
 * the booking charge dialog. Every attempt (paid or declined) is written to the audit log.
 */
export function chargeCustomAmount(input: CustomChargeInput, cardChoice: CardChoice) {
  return request((): CustomChargeResult => {
    const session = requireCapability(CAPABILITY)
    const db = getDb()
    const values = parseInput(customChargeSchema, input)
    const { client } = checkCharge(session, db, values)
    const card = resolveCard(db, client.id, cardChoice.kind === "hosted" ? { ...cardChoice, save: false } : cardChoice)
    const decline = declineReason(card)
    if (decline) {
      record(db, session, values, "failed", decline)
      fail("PAYMENT_DECLINED", decline)
    }
    if (needsAuthentication(card)) {
      return {
        outcome: "requires_action",
        challengeId: pendingCharges.hold({ values, staffId: session.userId }),
        amountCents: values.amount,
      }
    }
    const payment = record(db, session, values, "succeeded", null)
    return { outcome: "completed", paymentId: payment.id, amountCents: payment.amountCents }
  })
}

/** Finishes a charge after the mock 3D Secure step. Only the staff member who started it can finish it. */
export function completeCustomCharge(challengeId: string, approved: boolean) {
  return request((): CustomChargeResult => {
    const pending = pendingCharges.take(challengeId, (payload) => {
      const session = requireCapability(CAPABILITY)
      if (payload.staffId !== session.userId) forbidden()
    })
    const session = requireCapability(CAPABILITY)
    const db = getDb()
    if (!approved) {
      record(db, session, pending.values, "failed", AUTHENTICATION_FAILED_MESSAGE)
      fail("AUTHENTICATION_FAILED", AUTHENTICATION_FAILED_MESSAGE)
    }
    const payment = record(db, session, pending.values, "succeeded", null)
    return { outcome: "completed", paymentId: payment.id, amountCents: payment.amountCents }
  })
}

/** Latest custom charges at the sites this staff member can see. */
export function listRecentCustomCharges() {
  return request((): CustomChargeRow[] => {
    const session = requireCapability(CAPABILITY)
    const allowed = new Set(accessibleSiteIds(session))
    const db = getDb()
    return db.payments
      .filter((payment) => payment.type === "custom" && (!payment.siteId || allowed.has(payment.siteId)))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 20)
      .map((payment) => {
        const client = db.clients.find((candidate) => candidate.id === payment.clientId)
        return {
          id: payment.id,
          createdAt: payment.createdAt,
          clientName: client ? clientName(client) : "Unknown client",
          siteName: db.sites.find((site) => site.id === payment.siteId)?.name ?? "—",
          staffName: db.staffUsers.find((staff) => staff.id === payment.createdBy)?.name ?? "Staff",
          amountCents: payment.amountCents,
          status: payment.status,
          reason: payment.note ?? "",
        }
      })
  })
}
