import type { Metadata } from "next"

import { XeroMappingPage } from "./_components/xero-mapping-page"

export const metadata: Metadata = { title: "Xero mapping" }

export default function Page() {
  return <XeroMappingPage />
}
