import type { Metadata } from "next"

import { LoginAsPanel } from "@/app/dev/login-as/_components/login-as-panel"
import { MockSettingsCard } from "@/app/dev/login-as/_components/mock-settings-card"
import { PageHeader } from "@/components/shared/page-header"
import { safeNextPath } from "@/lib/navigation"

export const metadata: Metadata = { title: "Sign in as (dev)" }

export default async function LoginAsPage({ searchParams }: PageProps<"/dev/login-as">) {
  const { next } = await searchParams
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Sign in as"
        description="Pick any demo account to see the portal as that role. Data is generated in the browser and resets on reload."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <LoginAsPanel nextPath={safeNextPath(next)} />
        <MockSettingsCard />
      </div>
    </div>
  )
}
