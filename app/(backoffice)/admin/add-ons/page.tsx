import type { Metadata } from "next"

import { AddOnsPage } from "./_components/add-ons-page"

export const metadata: Metadata = { title: "Add-ons" }

export default function Page() {
  return <AddOnsPage />
}
