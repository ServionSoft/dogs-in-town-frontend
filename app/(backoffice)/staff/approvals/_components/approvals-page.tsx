"use client"

import { CheckCircle2Icon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField } from "@/components/backoffice/labelled-field"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useApi } from "@/hooks/use-api"
import { decideCharge, decideExtension, decidePause, listPendingApprovals, type ApprovalItem } from "@/lib/api/approvals"
import { errorMessage } from "@/lib/api/errors"
import { formatDate, todaySydney } from "@/lib/format"

export function ApprovalsPage() {
  const queue = useApi("approvals", () => listPendingApprovals())
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Approvals" description="Membership pauses, package extensions and charges over the staff limit." />
      <QueryState data={queue.data} loading={queue.loading} error={queue.error} onRetry={queue.reload}>
        {(items) =>
          items.length === 0 ? (
            <EmptyState icon={CheckCircle2Icon} title="Nothing waiting" description="New requests from clients and staff appear here." />
          ) : (
            <div className="grid items-start gap-4 lg:grid-cols-2">
              {items.map((item) => (
                <ApprovalCard key={item.id} item={item} onChanged={queue.reload} />
              ))}
            </div>
          )
        }
      </QueryState>
    </div>
  )
}

function ApprovalCard({ item, onChanged }: { item: ApprovalItem; onChanged: () => void }) {
  const [expiresOn, setExpiresOn] = useState(todaySydney())
  const [pending, setPending] = useState(false)

  async function decide(approve: boolean) {
    setPending(true)
    try {
      if (item.type === "membership_pause") await decidePause(item.id, approve)
      else if (item.type === "charge_over_limit") await decideCharge(item.id, approve)
      else await decideExtension(item.id, approve, approve ? expiresOn : undefined)
      toast.success(approve ? "Approved" : "Declined")
      onChanged()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title={item.clientName}
      description={item.reason}
      action={<Badge variant="warning">{TYPE_LABEL[item.type]}</Badge>}
      footer={
        <>
          <Button variant="outline" disabled={pending} onClick={() => void decide(false)}>
            Decline
          </Button>
          <Button disabled={pending} onClick={() => void decide(true)}>
            Approve
          </Button>
        </>
      }
    >
      <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[8rem_1fr]">
        {item.type === "membership_pause" && item.pauseFrom ? (
          <>
            <dt className="text-muted-foreground">Pause</dt>
            <dd>
              {formatDate(item.pauseFrom)} to {item.pauseTo ? formatDate(item.pauseTo) : "—"}
            </dd>
          </>
        ) : null}
        {item.type === "package_extension" && item.passCode ? (
          <>
            <dt className="text-muted-foreground">Pass</dt>
            <dd>
              <span className="font-mono text-xs">{item.passCode}</span>
              {item.passExpiresAt ? ` · expires ${formatDate(item.passExpiresAt)}` : ""}
            </dd>
          </>
        ) : null}
        {item.proofFileName ? (
          <>
            <dt className="text-muted-foreground">Proof</dt>
            <dd>{item.proofFileName}</dd>
          </>
        ) : null}
      </dl>
      {item.type === "package_extension" ? (
        <LabelledField id={`${item.id}-expiry`} label="New expiry" className="max-w-48">
          <Input id={`${item.id}-expiry`} type="date" value={expiresOn} onChange={(event) => setExpiresOn(event.target.value)} />
        </LabelledField>
      ) : null}
    </AdminSection>
  )
}

const TYPE_LABEL: Record<ApprovalItem["type"], string> = {
  membership_pause: "Membership pause",
  charge_over_limit: "Charge over limit",
  package_extension: "Package extension",
}
