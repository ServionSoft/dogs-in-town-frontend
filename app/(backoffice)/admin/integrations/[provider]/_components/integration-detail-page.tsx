"use client"

import Link from "next/link"
import { Fragment } from "react"

import { SyncEventList } from "@/app/(backoffice)/admin/_components/sync-event-list"
import { AdminSection } from "@/components/backoffice/admin-section"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { useApi } from "@/hooks/use-api"
import { getIntegration, isIntegrationProvider } from "@/lib/api/integrations"
import { listSyncEvents } from "@/lib/api/operations"
import { formatDateTime } from "@/lib/format"
import { INTEGRATION_HEALTH } from "@/lib/status"
import { cn } from "@/lib/utils"

export function IntegrationDetailPage({ provider }: { provider: string }) {
  const known = isIntegrationProvider(provider) ? provider : null
  const integration = useApi(`integration:${provider}`, () => getIntegration(provider))
  const events = useApi(known ? `integration-events:${known}` : null, () => listSyncEvents({ provider: known ?? "acuity", page: 1 }))

  return (
    <div className="flex flex-col gap-6">
      <QueryState data={integration.data} loading={integration.loading} error={integration.error} onRetry={integration.reload}>
        {(detail) => (
          <>
            <PageHeader
              title={detail.name}
              description={detail.purpose}
              actions={
                <span className="flex items-center gap-2">
                  <StatusBadge status={detail.health} map={INTEGRATION_HEALTH} />
                  {detail.provider === "xero" ? (
                    <Button variant="outline" nativeButton={false} render={<Link href="/admin/integrations/xero/mapping" />}>
                      Xero mapping
                    </Button>
                  ) : null}
                </span>
              }
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
                <p className="text-sm text-muted-foreground">Last sync</p>
                <p className="font-heading text-lg font-semibold">{detail.lastSyncAt ? formatDateTime(detail.lastSyncAt) : "No sync yet"}</p>
              </div>
              <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
                <p className="text-sm text-muted-foreground">Failed in the last 24 hours</p>
                <p className={cn("font-heading text-lg font-semibold", detail.failedLast24h > 0 && "text-destructive")}>{detail.failedLast24h}</p>
              </div>
            </div>
            <AdminSection title="Connection">
              {detail.connection.length === 0 ? (
                <p className="text-sm text-muted-foreground">Not connected. Deputy is optional.</p>
              ) : (
                <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[12rem_1fr]">
                  {detail.connection.map((field) => (
                    <Fragment key={field.label}>
                      <dt className="text-muted-foreground">{field.label}</dt>
                      <dd className="font-mono text-xs break-all">{field.value}</dd>
                    </Fragment>
                  ))}
                </dl>
              )}
            </AdminSection>
          </>
        )}
      </QueryState>
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-lg font-semibold">Event log</h2>
        <QueryState data={events.data} loading={events.loading} error={events.error} onRetry={events.reload}>
          {(page) => <SyncEventList rows={page.items} onChanged={() => { events.reload(); integration.reload() }} />}
        </QueryState>
      </section>
    </div>
  )
}
