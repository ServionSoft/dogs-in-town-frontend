import type { Metadata } from "next"

import { LoginForm } from "@/app/(auth)/login/_components/login-form"
import { safeNextPath } from "@/lib/navigation"

export const metadata: Metadata = { title: "Sign in" }

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, email } = await searchParams
  return <LoginForm nextPath={safeNextPath(next)} initialEmail={typeof email === "string" ? email : ""} />
}
