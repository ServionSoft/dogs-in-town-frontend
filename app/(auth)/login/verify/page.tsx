import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { VerifyCodeForm } from "@/app/(auth)/login/verify/_components/verify-code-form"
import { safeNextPath } from "@/lib/navigation"

export const metadata: Metadata = { title: "Enter your code" }

export default async function VerifyPage({ searchParams }: PageProps<"/login/verify">) {
  const { email, next } = await searchParams
  if (typeof email !== "string" || !email) redirect("/login")
  return <VerifyCodeForm email={email} nextPath={safeNextPath(next)} />
}
