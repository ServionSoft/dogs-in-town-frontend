"use client"

import { AlertTriangleIcon, EyeOffIcon, PlugIcon, ScrollTextIcon, SettingsIcon, ShieldCheckIcon } from "lucide-react"
import Link from "next/link"

import { AdminSection } from "@/components/backoffice/admin-section"
import { StatTile } from "@/components/backoffice/stat-tile"
import { PageHeader } from "@/components/shared/page-header"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { useApi } from "@/hooks/use-api"
import { listStaffUsers } from "@/lib/api/admin-users"
import { getTermsEditor } from "@/lib/api/admin-content"
import { listCategories } from "@/lib/api/catalogue"
import { listSyncExceptions } from "@/lib/api/integrations"
import { listAuditLogs, listIntegrations } from "@/lib/api/operations"
import { formatDate, formatDateTime } from "@/lib/format"
import { AUDIT_ACTION, INTEGRATION_HEALTH } from "@/lib/status"

const RECENT_CHANGES = 6

export function AdminOverview() {
  const services = useApi("admin-services", () => listCategories({ includeHidden: true }))
  const integrations = useApi("admin-integrations", listIntegrations)
  const exceptions = useApi("sync-exceptions", () => listSyncExceptions())
  const terms = useApi("admin-terms", getTermsEditor)
  const staff = useApi("admin-users", listStaffUsers)
  const audit = useApi("admin-overview-audit", () => listAuditLogs({ page: 1 }))

  const hidden = services.data?.filter((category) => !category.visible).length
  const unhealthy = integrations.data?.filter((integration) => integration.health !== "healthy" && integration.isRequiredAtLaunch).length
  const openExceptions = exceptions.data?.total
  const currentTerms = terms.data?.versions.find((version) => version.version === terms.data?.currentVersion)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Admin overview" description="Catalogue, integrations and recent changes at a glance." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatTile
          href="/admin/services"
          icon={SettingsIcon}
          label="Services"
          value={services.data?.length}
          hint={hidden === undefined ? undefined : hidden === 0 ? "All visible to clients" : `${hidden} hidden from clients`}
        />
        <StatTile
          href="/admin/categories"
          icon={EyeOffIcon}
          label="Hidden services"
          value={hidden}
          tone={hidden ? "attention" : "good"}
          hint="Edit visibility"
        />
        <StatTile
          href="/admin/integrations"
          icon={PlugIcon}
          label="Integrations needing attention"
          value={unhealthy}
          tone={unhealthy ? "attention" : "good"}
          hint="Required at launch only"
        />
        <StatTile
          href="/admin/sync-exceptions"
          icon={AlertTriangleIcon}
          label="Open sync exceptions"
          value={openExceptions}
          tone={openExceptions ? "attention" : "good"}
          hint="Failed or retrying"
        />
        <StatTile
          href="/admin/terms"
          icon={ScrollTextIcon}
          label="Current terms"
          value={terms.data?.currentVersion}
          hint={currentTerms ? `Published ${formatDate(currentTerms.publishedAt)}` : undefined}
        />
        <StatTile
          href="/admin/users"
          icon={ShieldCheckIcon}
          label="Active staff"
          value={staff.data?.filter((user) => user.active).length}
          hint={staff.data ? `${staff.data.length} accounts in total` : undefined}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminSection
          title="Integrations"
          description="Connection health for each provider."
          action={
            <Button size="sm" variant="ghost" nativeButton={false} render={<Link href="/admin/integrations" />}>
              View all
            </Button>
          }
        >
          <ul className="flex flex-col divide-y">
            {(integrations.data ?? []).map((integration) => (
              <li key={integration.provider} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{integration.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {integration.lastSyncAt ? `Last sync ${formatDateTime(integration.lastSyncAt)}` : "No sync yet"}
                  </span>
                </span>
                <StatusBadge status={integration.health} map={INTEGRATION_HEALTH} />
              </li>
            ))}
          </ul>
        </AdminSection>

        <AdminSection
          title="Recent changes"
          description="Latest entries in the audit log."
          action={
            <Button size="sm" variant="ghost" nativeButton={false} render={<Link href="/admin/audit" />}>
              Audit log
            </Button>
          }
        >
          {audit.data && audit.data.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">No changes recorded yet.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {(audit.data?.items ?? []).slice(0, RECENT_CHANGES).map((entry) => (
                <li key={entry.id} className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0">
                  <span className="text-sm">{entry.summary}</span>
                  <span className="text-xs text-muted-foreground">
                    {AUDIT_ACTION[entry.action]?.label ?? entry.action} · {entry.actorName} · {formatDateTime(entry.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AdminSection>
      </div>
    </div>
  )
}
