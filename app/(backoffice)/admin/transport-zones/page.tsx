import type { Metadata } from "next"

import { ZonesPage } from "./_components/zones-page"

export const metadata: Metadata = { title: "Transport zones" }

export default function Page() {
  return <ZonesPage />
}
