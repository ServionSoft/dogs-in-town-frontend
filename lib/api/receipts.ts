import { notFound, paginate, request } from "@/lib/api/client"
import { effectiveClientId, requireSession } from "@/lib/api/guards"
import { formatMoney, formatPaymentType } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import type { Id } from "@/lib/types"

export type ReceiptSummary = {
  id: Id
  title: string
  amountCents: number
  createdAt: string
}

export type ReceiptDetail = ReceiptSummary & {
  lines: { label: string; value: string }[]
}

function myId() {
  return effectiveClientId(requireSession())
}

function summaries(clientId: Id): ReceiptSummary[] {
  const db = getDb()
  const fromPayments = db.payments
    .filter((payment) => payment.clientId === clientId && payment.status === "succeeded")
    .map((payment): ReceiptSummary => {
      const booking = db.bookings.find((candidate) => candidate.id === payment.bookingId)
      const category = db.categories.find((candidate) => candidate.id === booking?.categoryId)
      return {
        id: payment.id,
        title: category?.name ?? formatPaymentType(payment.type),
        amountCents: payment.amountCents,
        createdAt: payment.createdAt,
      }
    })
  const fromPurchases = db.purchases
    .filter((purchase) => purchase.clientId === clientId)
    .map((purchase): ReceiptSummary => ({
      id: purchase.id,
      title: purchase.kind === "gift_card" ? "Gift card" : purchase.kind === "membership" ? "Membership" : "Package",
      amountCents: purchase.amountCents,
      createdAt: purchase.createdAt,
    }))
  return [...fromPayments, ...fromPurchases].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function listMyReceipts(page = 1) {
  return request(() => paginate(summaries(myId()), page, 15))
}

export function getMyReceipt(receiptId: Id) {
  return request((): ReceiptDetail => {
    const clientId = myId()
    const summary = summaries(clientId).find((item) => item.id === receiptId)
    if (!summary) notFound("Receipt")
    const db = getDb()
    const payment = db.payments.find((candidate) => candidate.id === receiptId && candidate.clientId === clientId)
    if (payment) {
      const booking = db.bookings.find((candidate) => candidate.id === payment.bookingId)
      return {
        ...summary,
        lines: [
          { label: "Type", value: formatPaymentType(payment.type) },
          ...(booking ? [{ label: "Booking", value: booking.reference }] : []),
          ...(payment.type === "custom" && payment.note ? [{ label: "Reason", value: payment.note }] : []),
          { label: "Amount", value: formatMoney(payment.amountCents) },
        ],
      }
    }
    const purchase = db.purchases.find((candidate) => candidate.id === receiptId && candidate.clientId === clientId)
    if (!purchase) notFound("Receipt")
    const gift = db.giftCards.find((candidate) => candidate.id === purchase.referenceId)
    const pass = db.packagePasses.find((candidate) => candidate.id === purchase.referenceId)
    const membership = db.memberships.find((candidate) => candidate.id === purchase.referenceId)
    const code = gift?.code ?? pass?.code ?? membership?.code ?? ""
    return {
      ...summary,
      lines: [
        ...(code ? [{ label: "Code", value: code }] : []),
        { label: "Amount", value: formatMoney(purchase.amountCents) },
      ],
    }
  })
}
