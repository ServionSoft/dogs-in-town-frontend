"use client"

import { CalendarPlusIcon, CircleAlertIcon } from "lucide-react"
import Link from "next/link"

import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useApi } from "@/hooks/use-api"
import { getAccountDashboard, type AccountDashboard as Dashboard } from "@/lib/api/account"
import { formatDate, formatDateTime } from "@/lib/format"
import { BOOKING_STATUS } from "@/lib/status"

export function AccountDashboard() {
  const dashboard = useApi("account-dashboard", getAccountDashboard)

  return (
    <QueryState data={dashboard.data} loading={dashboard.loading} error={dashboard.error} onRetry={dashboard.reload}>
      {(data) => <DashboardView data={data} />}
    </QueryState>
  )
}

function DashboardView({ data }: { data: Dashboard }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Hello, ${data.firstName}`}
        description="Your next visit, passes and wallet."
        actions={
          <Button render={<Link href="/book" />} nativeButton={false}>
            <CalendarPlusIcon data-icon="inline-start" />
            Book
          </Button>
        }
      />

      {data.alerts.map((alert) => (
        <Alert key={alert.title + alert.description}>
          <CircleAlertIcon />
          <AlertTitle>{alert.title}</AlertTitle>
          <AlertDescription>
            <p>{alert.description}</p>
            <Button variant="link" className="h-auto p-0" render={<Link href={alert.href} />} nativeButton={false}>
              View
            </Button>
          </AlertDescription>
        </Alert>
      ))}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Next booking</CardTitle>
          </CardHeader>
          <CardContent>
            {data.nextBooking ? (
              <Link href={`/account/bookings/${data.nextBooking.id}`} className="flex flex-wrap items-center justify-between gap-3">
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium">
                    {data.nextBooking.dogName}: {data.nextBooking.categoryName}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {formatDateTime(data.nextBooking.startAt)} · {data.nextBooking.siteName}
                  </span>
                </span>
                <StatusBadge status={data.nextBooking.status} map={BOOKING_STATUS} />
              </Link>
            ) : (
              <p className="text-sm text-muted-foreground">Nothing coming up.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Wallet</CardTitle>
            <CardDescription>Credit you can use at checkout.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <p className="text-2xl font-semibold">
              <Money cents={data.walletBalanceCents} />
            </p>
            <Button variant="link" className="h-auto self-start p-0" render={<Link href="/account/wallet" />} nativeButton={false}>
              Wallet and gift cards
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Membership</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {data.membership ? (
              <p>
                {data.membership.name} · {data.membership.status.replaceAll("_", " ")}
              </p>
            ) : (
              <p className="text-muted-foreground">No membership.</p>
            )}
            <Button variant="link" className="mt-2 h-auto p-0" render={<Link href="/account/membership" />} nativeButton={false}>
              View membership
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Gift cards</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {data.giftCards.length === 0 ? (
              <p className="text-muted-foreground">No gift cards on this account.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {data.giftCards.map((card) => (
                  <li key={card.id} className="flex justify-between gap-2">
                    <span>{card.code}</span>
                    <Money cents={card.balanceCents} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Packages</CardTitle>
          <CardDescription>Active passes and the visits left on each.</CardDescription>
        </CardHeader>
        <CardContent>
          {data.passes.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active packages.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {data.passes.map((pass) => (
                <li key={pass.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm first:pt-0 last:pb-0">
                  <span className="font-medium">{pass.name}</span>
                  <span className="text-muted-foreground">
                    {pass.visitsLeft} of {pass.visitsTotal} visits left · use by {formatDate(pass.expiresAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
