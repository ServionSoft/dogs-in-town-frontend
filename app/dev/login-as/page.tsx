import type { Metadata } from "next"

import { LoginAsPanel } from "@/app/dev/login-as/_components/login-as-panel"
import { PageHeader } from "@/components/shared/page-header"
import { safeNextPath } from "@/lib/navigation"

export const metadata: Metadata = { title: "Sign in as (dev)" }

export default async function LoginAsPage({ searchParams }: PageProps<"/dev/login-as">) {
  const { next } = await searchParams
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Sign in as"
        description="Demo impersonation is disabled. Sign in with a real staff or customer email and password."
      />
      <LoginAsPanel nextPath={safeNextPath(next)} />
    </div>
  )
}
