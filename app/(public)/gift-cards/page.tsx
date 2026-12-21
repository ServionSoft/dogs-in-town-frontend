import type { Metadata } from "next"

import { GiftCardOptions } from "@/app/(public)/gift-cards/_components/gift-card-options"
import { PageContainer } from "@/components/layout/page-container"
import { PageHeader } from "@/components/shared/page-header"

export const metadata: Metadata = { title: "Gift cards" }

export default function GiftCardsPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Gift cards"
        description="Give a dog lover credit for grooming, playcare or a stay. The recipient adds it to their account wallet."
      />
      <GiftCardOptions />
    </PageContainer>
  )
}
