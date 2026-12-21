import type { Metadata } from "next"

import { PackageCheckout } from "./_components/package-checkout"

export const metadata: Metadata = { title: "Buy a package" }

export default async function PackageCheckoutPage({ params }: PageProps<"/packages/[id]/checkout">) {
  const { id } = await params
  return <PackageCheckout productId={id} />
}
