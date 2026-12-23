import { apiGet, apiSend } from "@/lib/api/http"
import { parseInput } from "@/lib/api/client"
import { adjustmentReasonLabel } from "@/lib/validation/staff-ops"
import type { Id, Payment } from "@/lib/types"
import {
  adjustmentSchema,
  creditSchema,
  refundSchema,
  type AdjustmentInput,
  type CreditInput,
  type RefundInput,
} from "@/lib/validation/staff-ops"

export type AdjustmentHistoryItem = {
  id: Id
  clientName: string
  kind: string
  amountCents: number
  reason: string
  createdAt: string
}

function describe(code: string, note: string) {
  return `${adjustmentReasonLabel(code)}: ${note}`
}

export function issueCredit(input: CreditInput) {
  const data = parseInput(creditSchema, input)
  return apiSend("/api/v1/admin/wallet/credit", "POST", {
    clientId: data.clientId,
    amountCents: data.amount,
    reason: describe(data.reasonCode, data.note),
  })
}

export function adjustWallet(input: AdjustmentInput) {
  const data = parseInput(adjustmentSchema, input)
  return apiSend("/api/v1/admin/wallet/adjust", "POST", {
    clientId: data.clientId,
    amountCents: data.amount,
    direction: data.direction,
    reason: describe(data.reasonCode, data.note),
  })
}

export function refundPayment(input: RefundInput) {
  const data = parseInput(refundSchema, input)
  return apiSend("/api/v1/admin/payments/refund", "POST", {
    paymentId: data.paymentId,
    reason: describe(data.reasonCode, data.note),
  })
}

export function listAdjustmentHistory() {
  return apiGet<AdjustmentHistoryItem[]>("/api/v1/admin/adjustments")
}

export async function listRefundablePayments(clientId: Id) {
  const payments = await apiGet<Payment[]>(`/api/v1/commerce/payments/${clientId}`)
  return payments.filter((payment) => payment.status === "succeeded" && payment.type !== "refund")
}
