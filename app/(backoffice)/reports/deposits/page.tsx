import type { Metadata } from "next"

import { DepositsReport } from "../_components/deposits-report"

export const metadata: Metadata = { title: "Deposits and balances" }

export default function Page() {
  return <DepositsReport />
}
