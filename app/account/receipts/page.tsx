import type { Metadata } from "next"

import { ReceiptsPage } from "./_components/receipts-page"

export const metadata: Metadata = { title: "Receipts" }

export default function Page() {
  return <ReceiptsPage />
}
