"use client"

import Link from "next/link"

import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { useApi } from "@/hooks/use-api"
import { listIntegrations } from "@/lib/api/operations"
import { formatDateTime } from "@/lib/format"
import { INTEGRATION_HEALTH } from "@/lib/status"

export function IntegrationsPage() {
  const integrations = useApi("admin-integrations", listIntegrations)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Integrations" description="Connection health, last sync and failures in the last 24 hours." />
      <QueryState data={integrations.data} loading={integrations.loading} error={integrations.error} onRetry={integrations.reload}>
        {(rows) => (
          <div className="grid gap-4 md:grid-cols-2">
            {rows.map((integration) => (
              <Card key={integration.provider}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{integration.name}</CardTitle>
                    <StatusBadge status={integration.health} map={INTEGRATION_HEALTH} />
                  </div>
                  <CardDescription>{integration.purpose}</CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  <p>{integration.lastSyncAt ? `Last sync ${formatDateTime(integration.lastSyncAt)}` : "No sync yet"}</p>
                  <p>{integration.failedLast24h} failed in the last 24 hours</p>
                  {integration.isRequiredAtLaunch ? null : <p>Optional</p>}
                </CardContent>
                <CardFooter className="gap-2">
                  <Button size="sm" variant="outline" nativeButton={false} render={<Link href={`/admin/integrations/${integration.provider}`} />}>
                    Details
                  </Button>
                  {integration.provider === "xero" ? (
                    <Button size="sm" variant="outline" nativeButton={false} render={<Link href="/admin/integrations/xero/mapping" />}>
                      Mapping
                    </Button>
                  ) : null}
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </QueryState>
    </div>
  )
}
