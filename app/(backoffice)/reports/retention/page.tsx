import type { Metadata } from "next"

import { RetentionReport } from "../_components/retention-report"

export const metadata: Metadata = { title: "Retention" }

export default function Page() {
  return <RetentionReport />
}
