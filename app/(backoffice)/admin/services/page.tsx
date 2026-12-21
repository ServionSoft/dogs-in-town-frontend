import type { Metadata } from "next"

import { ServicesPage } from "./_components/services-page"

export const metadata: Metadata = { title: "Services" }

export default function Page() {
  return <ServicesPage />
}
