import type { Metadata } from "next"

import { PayLinkPage } from "./_components/pay-link-page"

export const metadata: Metadata = { title: "Pay a balance" }

export default async function Page({ params }: PageProps<"/pay/[token]">) {
  const { token } = await params
  return <PayLinkPage token={token} />
}
