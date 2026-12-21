import type { Metadata } from "next"

import { ClaimFlow } from "@/app/(auth)/claim/_components/claim-flow"

export const metadata: Metadata = { title: "Claim your account" }

export default async function ClaimPage({ searchParams }: PageProps<"/claim">) {
  const { email } = await searchParams
  return <ClaimFlow initialEmail={typeof email === "string" ? email : ""} />
}
