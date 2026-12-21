"use client"

import Link from "next/link"

import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useApi } from "@/hooks/use-api"
import { getMyPackages, type MyPackage } from "@/lib/api/account"
import { formatDate, formatDateTime } from "@/lib/format"
import { PASS_STATUS } from "@/lib/status"

export function PackagesPage() {
  const packages = useApi("my-packages", getMyPackages)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Packages" description="Visits left, expiry and where each visit was used." />
      <QueryState data={packages.data} loading={packages.loading} error={packages.error} onRetry={packages.reload}>
        {(items) =>
          items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No packages yet.{" "}
              <Link href="/packages" className="underline">
                See packages
              </Link>
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {items.map((item) => (
                <PackageCard key={item.id} item={item} />
              ))}
            </div>
          )
        }
      </QueryState>
    </div>
  )
}

function PackageCard({ item }: { item: MyPackage }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>{item.name}</CardTitle>
          <StatusBadge status={item.status} map={PASS_STATUS} />
        </div>
        <CardDescription>
          {item.code} · {item.dogNames.join(", ") || "No dog"} · {item.visitsLeft} of {item.visitsTotal} visits left · use by{" "}
          {formatDate(item.expiresAt)}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {item.redemptions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No visits used yet.</p>
        ) : (
          <ul className="flex flex-col divide-y text-sm">
            {item.redemptions.map((visit) => (
              <li key={visit.bookingId}>
                <Link href={`/account/bookings/${visit.bookingId}`} className="flex justify-between gap-3 py-2">
                  <span>
                    {visit.dogName} · {visit.reference}
                  </span>
                  <span className="text-muted-foreground">{formatDateTime(visit.startAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
