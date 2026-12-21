import type { Metadata } from "next"

import { TermsPage } from "./_components/terms-page"

export const metadata: Metadata = { title: "Terms" }

export default function Page() {
  return <TermsPage />
}
