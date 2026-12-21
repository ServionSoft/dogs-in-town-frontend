import type { Metadata } from "next"

import { PurchaseSuccess } from "./_components/purchase-success"

export const metadata: Metadata = { title: "Purchase complete" }

export default async function PurchaseSuccessPage({ params }: PageProps<"/purchase/success/[id]">) {
  const { id } = await params
  return <PurchaseSuccess purchaseId={id} />
}
