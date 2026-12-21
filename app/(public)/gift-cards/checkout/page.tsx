import type { Metadata } from "next"

import { GiftCardCheckout } from "./_components/gift-card-checkout"

export const metadata: Metadata = { title: "Buy a gift card" }

export default async function GiftCardCheckoutPage({ searchParams }: PageProps<"/gift-cards/checkout">) {
  const { product } = await searchParams
  return <GiftCardCheckout initialProductId={typeof product === "string" ? product : null} />
}
