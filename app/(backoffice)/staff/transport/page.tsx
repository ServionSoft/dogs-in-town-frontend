import type { Metadata } from "next"

import { TransportPage } from "./_components/transport-page"

export const metadata: Metadata = { title: "Transport" }

export default function Page() {
  return <TransportPage />
}
