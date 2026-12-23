"use client"

import { useState } from "react"
import { toast } from "sonner"

import { LabelledField } from "@/components/backoffice/labelled-field"
import { DataTable, type Column } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApi } from "@/hooks/use-api"
import { errorMessage } from "@/lib/api/errors"
import { listAuditFilters, listAuditLogs } from "@/lib/api/operations"
import { formatDateTime } from "@/lib/format"
import { AUDIT_ACTION } from "@/lib/status"
import type { AuditAction } from "@/lib/types"

type AuditRow = {
  id: string
  createdAt: string
  actorName: string
  action: AuditAction
  entityType: string
  entityId: string
  siteId: string | null
  summary: string
}

const COLUMNS: Column<AuditRow>[] = [
  { key: "when", header: "When", cell: (row) => formatDateTime(row.createdAt) },
  { key: "actor", header: "Actor", cell: (row) => row.actorName },
  { key: "action", header: "Action", cell: (row) => <Badge variant="secondary">{AUDIT_ACTION[row.action]?.label ?? row.action}</Badge> },
  {
    key: "entity",
    header: "Entity",
    cell: (row) => (
      <span className="flex flex-col">
        <span className="capitalize">{row.entityType}</span>
        <span className="font-mono text-xs text-muted-foreground">{row.entityId}</span>
      </span>
    ),
  },
  { key: "summary", header: "Summary", cell: (row) => row.summary },
]

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`
}

export function AuditPage() {
  const filters = useApi("audit-filters", listAuditFilters)
  const [actorId, setActorId] = useState("all")
  const [action, setAction] = useState("all")
  const [entityType, setEntityType] = useState("all")
  const [siteId, setSiteId] = useState("all")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [page, setPage] = useState(1)

  const query = {
    actorId: actorId === "all" ? undefined : actorId,
    action: action === "all" ? undefined : (action as AuditAction),
    entityType: entityType === "all" ? undefined : entityType,
    siteId: siteId === "all" ? undefined : siteId,
    from: from || undefined,
    to: to || undefined,
  }
  const logs = useApi(`audit:${JSON.stringify(query)}:${page}`, () => listAuditLogs({ ...query, page }))

  const actionItems = [{ value: "all", label: "All actions" }, ...Object.entries(AUDIT_ACTION).map(([value, meta]) => ({ value, label: meta.label }))]
  const actorItems = [{ value: "all", label: "All actors" }, ...(filters.data?.actors.map((actor) => ({ value: actor.id, label: actor.name })) ?? [])]
  const entityItems = [{ value: "all", label: "All entities" }, ...(filters.data?.entityTypes.map((type) => ({ value: type, label: type })) ?? [])]
  const siteItems = [{ value: "all", label: "All sites" }, ...(filters.data?.sites.map((site) => ({ value: site.id, label: site.name })) ?? [])]

  async function exportCsv() {
    try {
      const all = await listAuditLogs({ ...query, all: true })
      const siteName = new Map(filters.data?.sites.map((site) => [site.id, site.name]) ?? [])
      const header = ["When", "Actor", "Action", "Entity", "Entity id", "Site", "Summary"]
      const lines = all.items.map((row) =>
        [formatDateTime(row.createdAt), row.actorName, AUDIT_ACTION[row.action]?.label ?? row.action, row.entityType, row.entityId, row.siteId ? siteName.get(row.siteId) ?? row.siteId : "", row.summary]
          .map(csvCell)
          .join(",")
      )
      const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = "audit-log.csv"
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Audit log"
        description="Who changed what, on which site."
        actions={<Button variant="outline" onClick={() => void exportCsv()}>Export CSV</Button>}
      />
      <div className="grid gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 sm:grid-cols-2 lg:grid-cols-6">
        <Filter id="audit-actor" label="Actor" items={actorItems} value={actorId} onChange={(value) => { setActorId(value); setPage(1) }} />
        <Filter id="audit-action" label="Action" items={actionItems} value={action} onChange={(value) => { setAction(value); setPage(1) }} />
        <Filter id="audit-entity" label="Entity" items={entityItems} value={entityType} onChange={(value) => { setEntityType(value); setPage(1) }} />
        <Filter id="audit-site" label="Site" items={siteItems} value={siteId} onChange={(value) => { setSiteId(value); setPage(1) }} />
        <LabelledField id="audit-from" label="From">
          <Input id="audit-from" type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1) }} />
        </LabelledField>
        <LabelledField id="audit-to" label="To">
          <Input id="audit-to" type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1) }} />
        </LabelledField>
      </div>
      <QueryState data={logs.data} loading={logs.loading} error={logs.error} onRetry={logs.reload}>
        {(data) => (
          <DataTable
            columns={COLUMNS}
            rows={data.items}
            rowKey={(row) => row.id}
            empty="No audit entries match."
            pagination={{ page: data.page, pageSize: data.pageSize, total: data.total, onPageChange: setPage }}
          />
        )}
      </QueryState>
    </div>
  )
}

type FilterProps = { id: string; label: string; items: { value: string; label: string }[]; value: string; onChange: (value: string) => void }

function Filter({ id, label, items, value, onChange }: FilterProps) {
  return (
    <LabelledField id={id} label={label}>
      <Select items={items} value={value} onValueChange={(next) => onChange(next ?? "all")}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </LabelledField>
  )
}
