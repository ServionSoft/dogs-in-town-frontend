import type { Metadata } from "next"

import { CouponsPage } from "./_components/coupons-page"

export const metadata: Metadata = { title: "Coupons" }

export default function Page() {
  return <CouponsPage />
}
