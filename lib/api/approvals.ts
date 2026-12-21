import { ApiError, notFound, parseInput, request } from "@/lib/api/client"
import { recordAudit } from "@/lib/api/audit"
import { accessibleSiteIds, assertSiteAccess, requireCapability } from "@/lib/api/guards"
import { sydneyDateTime } from "@/lib/dates"
import { todaySydney } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import type { Id } from "@/lib/types"
import { extensionSchema } from "@/lib/validation/staff-ops"

export type ApprovalItem = {
  id: Id
  type: "membership_pause" | "package_extension" | "charge_over_limit"
  clientId: Id
  clientName: string
  reason: string
  proofFileName: string
  requestedAt: string
  pauseFrom: string | null
  pauseTo: string | null
  passCode: string | null
  passExpiresAt: string | null
}

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

function pendingQueue() {
  const session = requireCapability("approvals.decide")
  const db = getDb()
  const sites = new Set(accessibleSiteIds(session))
  return { session, db, sites }
}

export function listPendingApprovals() {
  return request((): ApprovalItem[] => {
    const { db, sites } = pendingQueue()
    return db.approvals
      .filter((approval) => approval.status === "pending" && sites.has(approval.siteId))
      .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))
      .map((approval) => {
        const client = db.clients.find((candidate) => candidate.id === approval.clientId)
        const membership = db.memberships.find((candidate) => candidate.id === approval.referenceId)
        const pass = db.packagePasses.find((candidate) => candidate.id === approval.referenceId)
        return {
          id: approval.id,
          type: approval.type,
          clientId: approval.clientId,
          clientName: client ? `${client.firstName} ${client.lastName}` : "Client",
          reason: approval.reason,
          proofFileName: approval.proofFileName,
          requestedAt: approval.requestedAt,
          pauseFrom: membership?.pauseRequest?.from ?? null,
          pauseTo: membership?.pauseRequest?.to ?? null,
          passCode: pass?.code ?? null,
          passExpiresAt: pass?.expiresAt ?? null,
        }
      })
  })
}

function openApproval(approvalId: Id) {
  const { session, db } = pendingQueue()
  const approval = db.approvals.find((candidate) => candidate.id === approvalId)
  if (!approval) notFound("Approval")
  assertSiteAccess(session, approval.siteId)
  if (approval.status !== "pending") fail("VALIDATION_ERROR", "This request has already been decided.")
  return { session, db, approval }
}

export function decidePause(approvalId: Id, approve: boolean) {
  return request(() => {
    const { session, db, approval } = openApproval(approvalId)
    if (approval.type !== "membership_pause") notFound("Approval")
    const membership = db.memberships.find((candidate) => candidate.id === approval.referenceId)
    if (!membership) notFound("Membership")
    const now = new Date().toISOString()
    approval.status = approve ? "approved" : "declined"
    approval.decidedBy = session.userId
    approval.decidedAt = now
    if (approve) {
      membership.status = "paused"
    } else {
      membership.status = "active"
      membership.pauseRequest = null
    }
    recordAudit(session, {
      action: approve ? "membership.pause_approve" : "membership.pause_decline",
      entityType: "membership",
      entityId: membership.id,
      summary: `${approve ? "Approved" : "Declined"} a pause for membership ${membership.code}.`,
    })
    return { id: approval.id, status: approval.status }
  })
}

export function decideExtension(approvalId: Id, approve: boolean, expiresOn?: string) {
  return request(() => {
    const { session, db, approval } = openApproval(approvalId)
    if (approval.type !== "package_extension") notFound("Approval")
    const pass = db.packagePasses.find((candidate) => candidate.id === approval.referenceId)
    if (!pass) notFound("Package")
    const now = new Date().toISOString()
    if (approve) {
      const { expiresOn: next } = parseInput(extensionSchema, { expiresOn })
      if (next < todaySydney()) fail("VALIDATION_ERROR", "The new expiry can't be in the past.")
      pass.expiresAt = sydneyDateTime(next, 23, 59)
      if (pass.visitsUsed < pass.visitsTotal) pass.status = "active"
    }
    approval.status = approve ? "approved" : "declined"
    approval.decidedBy = session.userId
    approval.decidedAt = now
    recordAudit(session, {
      action: approve ? "package.extension_approve" : "package.extension_decline",
      entityType: "package_pass",
      entityId: pass.id,
      summary: approve
        ? `Extended package ${pass.code}.`
        : `Declined an extension for package ${pass.code}.`,
    })
    return { id: approval.id, status: approval.status }
  })
}

export function decideCharge(approvalId: Id, approve: boolean) {
  return request(() => {
    const { session, approval } = openApproval(approvalId)
    if (approval.type !== "charge_over_limit") notFound("Approval")
    const now = new Date().toISOString()
    approval.status = approve ? "approved" : "declined"
    approval.decidedBy = session.userId
    approval.decidedAt = now
    recordAudit(session, {
      action: "payment.charge_balance",
      entityType: "booking",
      entityId: approval.referenceId,
      summary: approve ? `Approved a charge over the staff limit. ${approval.reason}` : `Declined a charge over the staff limit. ${approval.reason}`,
    })
    return { id: approval.id, status: approval.status }
  })
}
