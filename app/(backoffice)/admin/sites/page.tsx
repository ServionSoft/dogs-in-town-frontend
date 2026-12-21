import type { Metadata } from "next"

import { SitesPage } from "./_components/sites-page"

export const metadata: Metadata = { title: "Sites" }

export default function Page() {
  return <SitesPage />
}
