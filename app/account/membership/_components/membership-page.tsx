"use client"

import Link from "next/link"

import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { useApi } from "@/hooks/use-api"
import { listMembershipPlans } from "@/lib/api/catalogue"
import { getMyAccount } from "@/lib/api/clients"
import { listMemberships } from "@/lib/api/commerce"

import { MembershipCard } from "./membership-card"

export function MembershipPage() {
  const account = useApi("my-account", getMyAccount)
  const plans = useApi("membership-plans", listMembershipPlans)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Membership" description="Your weekly visits, next charge and plan changes." />
      <QueryState data={account.data} loading={account.loading} error={account.error} onRetry={account.reload}>
        {(me) => <MembershipList clientId={me.client.id} plans={plans.data ?? []} />}
      </QueryState>
    </div>
  )
}

function MembershipList({ clientId, plans }: { clientId: string; plans: Awaited<ReturnType<typeof listMembershipPlans>> }) {
  const memberships = useApi(`my-memberships:${clientId}`, () => listMemberships(clientId))
  return (
    <QueryState data={memberships.data} loading={memberships.loading} error={memberships.error} onRetry={memberships.reload}>
      {(items) =>
        items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No membership yet.{" "}
            <Link href="/memberships" className="underline">
              See memberships
            </Link>
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {items.map((item) => (
              <MembershipCard key={item.id} item={item} plans={plans} onChanged={memberships.reload} />
            ))}
          </div>
        )
      }
    </QueryState>
  )
}
