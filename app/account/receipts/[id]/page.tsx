import type { Metadata } from "next"

import { ReceiptDetailPage } from "./_components/receipt-detail-page"

export const metadata: Metadata = { title: "Receipt" }

export default async function Page({ params }: PageProps<"/account/receipts/[id]">) {
  const { id } = await params
  return <ReceiptDetailPage receiptId={id} />
}
