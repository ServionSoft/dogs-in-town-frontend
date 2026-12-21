import { ApiError, notFound, parseInput, request } from "@/lib/api/client"
import { recordAudit } from "@/lib/api/audit"
import { walletBalance } from "@/lib/api/clients"
import { accessibleSiteIds, assertSiteAccess, requireCapability } from "@/lib/api/guards"
import { getDb } from "@/lib/mock/db"
import type { Id, Payment } from "@/lib/types"
import {
  adjustmentReasonLabel,
  adjustmentSchema,
  creditSchema,
  refundSchema,
  type AdjustmentInput,
  type CreditInput,
  type RefundInput,
} from "@/lib/validation/staff-ops"

/** Custom charges can be refunded too, so a wrong charge can be undone. */
const REFUNDABLE = new Set<Payment["type"]>(["deposit", "full", "balance", "extra", "custom"])

export type AdjustmentHistoryItem = {
  id: Id
  clientName: string
  kind: string
  amountCents: number
  reason: string
  createdAt: string
}

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

function openClient(clientId: Id) {
  const session = requireCapability("wallet.adjust")
  const db = getDb()
  const client = db.clients.find((candidate) => candidate.id === clientId)
  if (!client) notFound("Client")
  assertSiteAccess(session, client.homeSiteId)
  return { session, db, client }
}

function describe(code: string, note: string) {
  return `${adjustmentReasonLabel(code)}: ${note}`
}

export function issueCredit(input: CreditInput) {
  return request(() => {
    const data = parseInput(creditSchema, input)
    const { session, db, client } = openClient(data.clientId)
    const reason = describe(data.reasonCode, data.note)
    db.walletEntries.unshift({
      id: `wallet-live-${db.walletEntries.length + 1}`,
      clientId: client.id,
      type: "credit_issued",
      amountCents: data.amount,
      reason,
      bookingId: null,
      createdBy: session.userId,
      createdAt: new Date().toISOString(),
    })
    recordAudit(session, {
      action: "wallet.adjust",
      entityType: "client",
      entityId: client.id,
      summary: `Issued credit to ${client.firstName} ${client.lastName}. ${reason}`,
    })
    return { balanceCents: walletBalance(db, client.id) }
  })
}

export function adjustWallet(input: AdjustmentInput) {
  return request(() => {
    const data = parseInput(adjustmentSchema, input)
    const { session, db, client } = openClient(data.clientId)
    const signed = data.direction === "debit" ? -data.amount : data.amount
    if (walletBalance(db, client.id) + signed < 0) {
      fail("VALIDATION_ERROR", "That would take the wallet below zero.")
    }
    const reason = describe(data.reasonCode, data.note)
    db.walletEntries.unshift({
      id: `wallet-live-${db.walletEntries.length + 1}`,
      clientId: client.id,
      type: "adjustment",
      amountCents: signed,
      reason,
      bookingId: null,
      createdBy: session.userId,
      createdAt: new Date().toISOString(),
    })
    recordAudit(session, {
      action: "wallet.adjust",
      entityType: "client",
      entityId: client.id,
      summary: `Adjusted the wallet for ${client.firstName} ${client.lastName}. ${reason}`,
    })
    return { balanceCents: walletBalance(db, client.id) }
  })
}

/** Refunds the whole payment. The amount is the payment's amount, not a typed figure. */
export function refundPayment(input: RefundInput) {
  return request(() => {
    const data = parseInput(refundSchema, input)
    const session = requireCapability("payments.refund")
    const db = getDb()
    const payment = db.payments.find((candidate) => candidate.id === data.paymentId)
    if (!payment || !payment.clientId) notFound("Payment")
    const client = db.clients.find((candidate) => candidate.id === payment.clientId)
    if (!client) notFound("Client")
    assertSiteAccess(session, client.homeSiteId)
    if (payment.status !== "succeeded" || !REFUNDABLE.has(payment.type)) {
      fail("VALIDATION_ERROR", "That payment can't be refunded.")
    }
    payment.status = "refunded"
    const reason = describe(data.reasonCode, data.note)
    payment.note = reason
    recordAudit(session, {
      action: "payment.refund",
      entityType: "payment",
      entityId: payment.id,
      summary: `Refunded a ${payment.type} payment for ${client.firstName} ${client.lastName}. ${reason}`,
    })
    return { id: payment.id, status: payment.status }
  })
}

export function listAdjustmentHistory() {
  return request((): AdjustmentHistoryItem[] => {
    const session = requireCapability("wallet.adjust")
    const db = getDb()
    const sites = new Set(accessibleSiteIds(session))
    const clientName = (clientId: Id | null) => {
      const client = db.clients.find((candidate) => candidate.id === clientId)
      if (!client || !sites.has(client.homeSiteId)) return null
      return `${client.firstName} ${client.lastName}`
    }
    const credits = db.walletEntries
      .filter((entry) => entry.type === "credit_issued" || entry.type === "adjustment")
      .map((entry) => {
        const name = clientName(entry.clientId)
        if (!name) return null
        return {
          id: entry.id,
          clientName: name,
          kind: entry.type === "credit_issued" ? "Credit" : "Adjustment",
          amountCents: entry.amountCents,
          reason: entry.reason,
          createdAt: entry.createdAt,
        }
      })
    const refunds = db.payments
      .filter((payment) => payment.status === "refunded")
      .map((payment) => {
        const name = clientName(payment.clientId)
        if (!name) return null
        return {
          id: payment.id,
          clientName: name,
          kind: "Refund",
          amountCents: -payment.amountCents,
          reason: payment.note || payment.type,
          createdAt: payment.createdAt,
        }
      })
    return [...credits, ...refunds]
      .filter((item): item is AdjustmentHistoryItem => item !== null)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 30)
  })
}

export function listRefundablePayments(clientId: Id) {
  return request(() => {
    const { db, client } = openClient(clientId)
    return db.payments
      .filter(
        (payment) =>
          payment.clientId === client.id && payment.status === "succeeded" && REFUNDABLE.has(payment.type)
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((payment) => ({
        id: payment.id,
        type: payment.type,
        amountCents: payment.amountCents,
        createdAt: payment.createdAt,
        bookingId: payment.bookingId,
      }))
  })
}
