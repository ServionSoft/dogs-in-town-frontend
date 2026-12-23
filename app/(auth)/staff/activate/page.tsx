import type { Metadata } from "next"

import { StaffActivateForm } from "@/app/(auth)/staff/activate/_components/staff-activate-form"

export const metadata: Metadata = { title: "Activate staff account" }

export default async function StaffActivatePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams
  return <StaffActivateForm token={typeof token === "string" ? token : ""} />
}
