"use client"

import { SyncEventList } from "@/app/(backoffice)/admin/_components/sync-event-list"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { useApi } from "@/hooks/use-api"
import { listSyncExceptions } from "@/lib/api/integrations"

export function SyncExceptionsPage() {
  const queue = useApi("sync-exceptions", () => listSyncExceptions())
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Sync exceptions"
        description="Failed webhooks, Xero postings that did not balance, and Lightspeed sales with no booking to match."
      />
      <QueryState data={queue.data} loading={queue.loading} error={queue.error} onRetry={queue.reload}>
        {(page) => <SyncEventList rows={page.items} onChanged={queue.reload} />}
      </QueryState>
    </div>
  )
}
