import type { Metadata } from "next"

import { MembershipPage } from "./_components/membership-page"

export const metadata: Metadata = { title: "My membership" }

export default function Page() {
  return <MembershipPage />
}
