import type { Metadata } from "next"

import { LapsedReport } from "../_components/lapsed-report"

export const metadata: Metadata = { title: "Lapsed clients" }

export default function Page() {
  return <LapsedReport />
}
