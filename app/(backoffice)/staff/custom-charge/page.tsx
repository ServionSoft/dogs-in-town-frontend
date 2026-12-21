import type { Metadata } from "next"

import { CustomChargePage } from "./_components/custom-charge-page"

export const metadata: Metadata = { title: "Custom charge" }

export default function Page() {
  return <CustomChargePage />
}
