import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { VerifyEmailForm } from "./_components/verify-email-form"

export const metadata: Metadata = { title: "Verify your email" }

export default async function VerifyEmailPage({ searchParams }: PageProps<"/register/verify">) {
  const { email } = await searchParams
  if (typeof email !== "string" || !email) redirect("/register")
  return <VerifyEmailForm email={email} />
}
