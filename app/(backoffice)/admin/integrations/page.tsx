import type { Metadata } from "next"

import { IntegrationsPage } from "./_components/integrations-page"

export const metadata: Metadata = { title: "Integrations" }

export default function Page() {
  return <IntegrationsPage />
}
