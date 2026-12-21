"use client"

import { ArrowLeftIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { PageContainer } from "@/components/layout/page-container"
import { RequireSession } from "@/components/layout/require-session"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { canActAsClient } from "@/lib/permissions"

type CheckoutPageProps = {
  title: string
  description?: ReactNode
  backHref: string
  backLabel: string
  /** Packages and memberships belong to a client account; gift cards can be bought as a guest. */
  requireClient?: boolean
  children: ReactNode
}

export function CheckoutPage({ title, description, backHref, backLabel, requireClient, children }: CheckoutPageProps) {
  const page = (
    <PageContainer>
      <div className="flex flex-col gap-2">
        <Button variant="ghost" size="sm" className="self-start" render={<Link href={backHref} />} nativeButton={false}>
          <ArrowLeftIcon data-icon="inline-start" />
          {backLabel}
        </Button>
        <PageHeader title={title} description={description} />
      </div>
      {children}
    </PageContainer>
  )
  return requireClient ? <RequireSession allow={canActAsClient}>{page}</RequireSession> : page
}
