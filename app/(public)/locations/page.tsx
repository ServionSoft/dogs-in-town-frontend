import type { Metadata } from "next"

import { LocationList } from "@/app/(public)/locations/_components/location-list"
import { PageContainer } from "@/components/layout/page-container"
import { PageHeader } from "@/components/shared/page-header"

export const metadata: Metadata = { title: "Locations" }

export default function LocationsPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Locations"
        description="Five shops across Sydney's inner east and inner west. Transport runs leave from Alexandria, Marrickville and Zetland."
      />
      <LocationList />
    </PageContainer>
  )
}
