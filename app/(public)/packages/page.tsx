import type { Metadata } from "next"

import { PackageCatalogue } from "@/app/(public)/packages/_components/package-catalogue"
import { PageContainer } from "@/components/layout/page-container"
import { PageHeader } from "@/components/shared/page-header"

export const metadata: Metadata = { title: "Packages" }

export default function PackagesPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Packages"
        description="Prepaid visit passes. Buy 5 or 10 visits and book each day from your account."
      />
      <PackageCatalogue />
    </PageContainer>
  )
}
