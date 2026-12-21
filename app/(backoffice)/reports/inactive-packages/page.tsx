import type { Metadata } from "next"

import { InactivePackagesReport } from "../_components/inactive-packages-report"

export const metadata: Metadata = { title: "Inactive packages" }

export default function Page() {
  return <InactivePackagesReport />
}
