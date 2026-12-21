import type { Metadata } from "next"

import { IntroReport } from "../_components/intro-report"

export const metadata: Metadata = { title: "Intro conversion" }

export default function Page() {
  return <IntroReport />
}
