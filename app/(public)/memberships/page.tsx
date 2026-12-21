import type { Metadata } from "next"

import { MembershipCatalogue } from "@/app/(public)/memberships/_components/membership-catalogue"
import { PageContainer } from "@/components/layout/page-container"
import { PageHeader } from "@/components/shared/page-header"

export const metadata: Metadata = { title: "Memberships" }

export default function MembershipsPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Memberships"
        description="A set number of Playcare days every week, charged weekly to your card. No lock-in contract."
      />
      <MembershipCatalogue />
    </PageContainer>
  )
}
