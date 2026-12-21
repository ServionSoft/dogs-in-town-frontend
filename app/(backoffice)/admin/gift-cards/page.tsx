import type { Metadata } from "next"

import { GiftCardsPage } from "./_components/gift-cards-page"

export const metadata: Metadata = { title: "Gift cards" }

export default function Page() {
  return <GiftCardsPage />
}
