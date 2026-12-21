import type { Metadata } from "next"

import { NoShowsReport } from "../_components/no-shows-report"

export const metadata: Metadata = { title: "No-shows" }

export default function Page() {
  return <NoShowsReport />
}
