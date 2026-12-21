import type { Metadata } from "next"

import { FormsPage } from "./_components/forms-page"

export const metadata: Metadata = { title: "Forms" }

export default function Page() {
  return <FormsPage />
}
