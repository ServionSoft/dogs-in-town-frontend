import type { Metadata } from "next"

import { MembershipsPage } from "./_components/memberships-page"

export const metadata: Metadata = { title: "Memberships" }

export default function Page() {
  return <MembershipsPage />
}
