import type { Metadata } from "next"

import { MembershipsReport } from "../_components/memberships-report"

export const metadata: Metadata = { title: "Membership health" }

export default function Page() {
  return <MembershipsReport />
}
