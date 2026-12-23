import type { Metadata } from "next"

import { RecoverForm } from "./_components/recover-form"

export const metadata: Metadata = { title: "Recover account" }

export default async function RecoverPage({ searchParams }: PageProps<"/recover">) {
  const { email } = await searchParams
  return <RecoverForm initialEmail={typeof email === "string" ? email : ""} />
}
