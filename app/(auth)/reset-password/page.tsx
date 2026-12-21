import type { Metadata } from "next"

import { ResetPasswordForm } from "@/app/(auth)/reset-password/_components/reset-password-form"

export const metadata: Metadata = { title: "Reset password" }

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { email, code } = await searchParams
  return (
    <ResetPasswordForm
      email={typeof email === "string" ? email : ""}
      code={typeof code === "string" ? code : ""}
    />
  )
}
