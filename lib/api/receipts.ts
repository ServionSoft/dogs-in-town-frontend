import { apiGet } from "@/lib/api/http"
import type { Id, Paginated } from "@/lib/types"

export type ReceiptSummary = {
  id: Id
  title: string
  amountCents: number
  createdAt: string
}

export type ReceiptDetail = ReceiptSummary & {
  lines: { label: string; value: string }[]
}

export function listMyReceipts(page = 1) {
  return apiGet<Paginated<ReceiptSummary>>(`/api/v1/commerce/receipts?page=${page}`)
}

export function getMyReceipt(receiptId: Id) {
  return apiGet<ReceiptDetail>(`/api/v1/commerce/receipts/${receiptId}`)
}
