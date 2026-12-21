import type { Metadata } from "next"

import { PackagesPage } from "./_components/packages-page"

export const metadata: Metadata = { title: "My packages" }

export default function Page() {
  return <PackagesPage />
}
