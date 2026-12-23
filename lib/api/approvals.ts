import { apiGet, apiSend } from "@/lib/api/http"
import type { Approval, Id } from "@/lib/types"

export type ApprovalItem = Approval & {
  clientName: string
  pauseFrom: string | null
  pauseTo: string | null
  passCode: string | null
  passExpiresAt: string | null
}

export function listPendingApprovals() {
  return apiGet<ApprovalItem[]>("/api/v1/admin/approvals?status=pending")
}

export function decidePause(approvalId: Id, approve: boolean) {
  return apiSend(`/api/v1/admin/approvals/${approvalId}/decide`, "POST", { approve })
}

export function decideExtension(approvalId: Id, approve: boolean, expiresOn?: string) {
  return apiSend(`/api/v1/admin/approvals/${approvalId}/decide`, "POST", { approve, expiresOn })
}

export function decideCharge(approvalId: Id, approve: boolean) {
  return apiSend(`/api/v1/admin/approvals/${approvalId}/decide`, "POST", { approve })
}
