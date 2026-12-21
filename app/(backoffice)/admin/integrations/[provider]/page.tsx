import type { Metadata } from "next"

import { IntegrationDetailPage } from "./_components/integration-detail-page"

export const metadata: Metadata = { title: "Integration" }

export default async function Page({ params }: PageProps<"/admin/integrations/[provider]">) {
  const { provider } = await params
  return <IntegrationDetailPage provider={provider} />
}
