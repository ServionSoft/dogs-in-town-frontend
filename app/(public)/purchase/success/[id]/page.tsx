import type { Metadata } from "next"

import { PurchaseSuccess } from "./_components/purchase-success"

export const metadata: Metadata = { title: "Purchase" }

export default async function PurchaseSuccessPage({
  params,
  searchParams,
}: PageProps<"/purchase/success/[id]">) {
  const { id } = await params
  const query = await searchParams
  const guest = typeof query.guest === "string" ? query.guest : null
  return <PurchaseSuccess purchaseId={id} guestToken={guest} />
}
