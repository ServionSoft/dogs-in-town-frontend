"use client"

import { CheckCircle2Icon } from "lucide-react"
import { toast } from "sonner"

import { EmptyState } from "@/components/shared/empty-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { errorMessage } from "@/lib/api/errors"
import { retrySyncEvent, resolveSyncEvent } from "@/lib/api/integrations"
import { formatDateTime } from "@/lib/format"
import { SYNC_EVENT_STATUS } from "@/lib/status"
import type { SyncEvent } from "@/lib/types"
import { cn } from "@/lib/utils"

type Row = SyncEvent & { kind?: string }

export function SyncEventList({ rows, onChanged }: { rows: Row[]; onChanged: () => void }) {
  async function run(action: () => Promise<unknown>, message: string) {
    try {
      await action()
      toast.success(message)
      onChanged()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  if (rows.length === 0) {
    return <EmptyState icon={CheckCircle2Icon} title="All clear" description="No events need attention." />
  }

  return (
    <div className="flex flex-col gap-3">
      {rows.map((event) => {
        const waiting = event.status === "failed" || event.status === "retrying"
        return (
          <article
            key={event.id}
            className={cn(
              "rounded-xl border-l-4 bg-card p-4 text-sm ring-1 ring-foreground/10",
              event.status === "failed" ? "border-l-destructive" : event.status === "retrying" ? "border-l-warning" : "border-l-transparent"
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{event.eventType}</span>
                  <StatusBadge status={event.status} map={SYNC_EVENT_STATUS} />
                  {event.kind ? <span className="text-muted-foreground">{event.kind}</span> : null}
                </div>
                <p className="text-xs text-muted-foreground">
                  <span className="capitalize">{event.provider}</span> · {formatDateTime(event.receivedAt)} ·{" "}
                  <span className="font-mono">{event.externalEventId}</span>
                  {event.retryCount > 0 ? ` · ${event.retryCount} retries` : ""}
                </p>
              </div>
              {waiting ? (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => void run(() => retrySyncEvent(event.id), "Event retried")}>
                    Retry
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void run(() => resolveSyncEvent(event.id), "Event resolved")}>
                    Resolve
                  </Button>
                </div>
              ) : null}
            </div>
            {event.errorSummary ? <p className="mt-2">{event.errorSummary}</p> : null}
            <details className="mt-2">
              <summary className="cursor-pointer text-xs text-muted-foreground">Payload</summary>
              <pre className="mt-2 overflow-auto rounded-md bg-muted p-3 text-xs">{JSON.stringify(event.payload, null, 2)}</pre>
            </details>
          </article>
        )
      })}
    </div>
  )
}
