import type { Metadata } from "next"

import { RegisterForm } from "@/app/(auth)/register/_components/register-form"
import { safeNextPath } from "@/lib/navigation"

export const metadata: Metadata = { title: "Create an account" }

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const { next } = await searchParams
  return <RegisterForm nextPath={safeNextPath(next)} />
}
