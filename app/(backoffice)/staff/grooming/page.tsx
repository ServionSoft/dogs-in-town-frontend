import type { Metadata } from "next"

import { GroomingPage } from "./_components/grooming-page"

export const metadata: Metadata = { title: "Grooming" }

export default function Page() {
  return <GroomingPage />
}
