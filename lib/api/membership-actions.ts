import { ApiError, notFound, parseInput, request } from "@/lib/api/client"
import { dogOptions } from "@/lib/api/purchase-checkout"
import { effectiveClientId, requireSession } from "@/lib/api/guards"
import { todaySydney } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import { categoryIdForPlan } from "@/lib/purchases/rules"
import type { Id, Membership } from "@/lib/types"
import { membershipPlanSchema, pauseRequestSchema, type PauseRequestInput } from "@/lib/validation/account"

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

function ownedMembership(membershipId: Id): Membership {
  const clientId = effectiveClientId(requireSession())
  const membership = getDb().memberships.find((candidate) => candidate.id === membershipId)
  if (!membership || membership.clientId !== clientId) notFound("Membership")
  return membership
}

/**
 * The new weekly price applies from the next charge. Nothing is charged or refunded today,
 * because the proration rule (OD-06) isn't settled.
 */
export function changeMyMembershipPlan(membershipId: Id, planId: Id) {
  return request(() => {
    const membership = ownedMembership(membershipId)
    if (membership.status !== "active") fail("MEMBERSHIP_INACTIVE", "Only an active membership can change plan.")
    const db = getDb()
    const { planId: nextPlanId } = parseInput(membershipPlanSchema, { planId })
    const plan = db.membershipPlans.find((candidate) => candidate.id === nextPlanId)
    if (!plan) notFound("Membership")
    if (plan.id === membership.planId) return { id: membership.id, planId: plan.id }
    const dogId = membership.dogIds[0]
    const option = dogId ? dogOptions(db, membership.clientId, categoryIdForPlan(plan)).find((item) => item.dog.id === dogId) : undefined
    if (!option) fail("DOG_NOT_ELIGIBLE", "This dog can't join that plan.")
    if (option.eligibility.status === "blocked") fail("DOG_NOT_ELIGIBLE", option.eligibility.reasons[0])
    membership.planId = plan.id
    return { id: membership.id, planId: plan.id }
  })
}

/** Records a pause request for a manager. It never pauses the membership by itself. */
export function requestMembershipPause(membershipId: Id, input: PauseRequestInput) {
  return request(() => {
    const membership = ownedMembership(membershipId)
    const data = parseInput(pauseRequestSchema, input)
    if (data.from < todaySydney()) fail("VALIDATION_ERROR", "The pause can't start in the past.")
    const db = getDb()
    const already = db.approvals.some(
      (approval) => approval.referenceId === membership.id && approval.type === "membership_pause" && approval.status === "pending"
    )
    if (already || membership.pauseRequest) fail("PAUSE_PENDING", "A pause request is already waiting for approval.")
    if (membership.status !== "active") fail("MEMBERSHIP_INACTIVE", "Only an active membership can be paused.")
    const client = db.clients.find((candidate) => candidate.id === membership.clientId)
    const now = new Date().toISOString()
    membership.status = "pause_requested"
    membership.pauseRequest = { from: data.from, to: data.to, reason: data.reason, proofFileName: data.proofFileName }
    db.approvals.push({
      id: `approval-live-${db.approvals.length + 1}`,
      type: "membership_pause",
      clientId: membership.clientId,
      siteId: client?.homeSiteId ?? membership.clientId,
      referenceId: membership.id,
      reason: data.reason,
      proofFileName: data.proofFileName,
      status: "pending",
      requestedAt: now,
      decidedBy: null,
      decidedAt: null,
    })
    return { id: membership.id, status: membership.status }
  })
}
