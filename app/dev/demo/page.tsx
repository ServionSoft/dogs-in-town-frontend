import type { Metadata } from "next"

import { DemoGuide } from "./_components/demo-guide"

export const metadata: Metadata = { title: "Demo guide" }

export default function DemoPage() {
  return <DemoGuide />
}
