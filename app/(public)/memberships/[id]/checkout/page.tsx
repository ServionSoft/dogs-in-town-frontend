import type { Metadata } from "next"

import { MembershipCheckout } from "./_components/membership-checkout"

export const metadata: Metadata = { title: "Start a membership" }

export default async function MembershipCheckoutPage({ params }: PageProps<"/memberships/[id]/checkout">) {
  const { id } = await params
  return <MembershipCheckout planId={id} />
}
