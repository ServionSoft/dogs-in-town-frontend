import { apiSend } from "@/lib/api/http"
import type { Id } from "@/lib/types"
import type { PauseRequestInput } from "@/lib/validation/account"

export function changeMyMembershipPlan(membershipId: Id, planId: Id) {
  return apiSend<{ id: Id; planId: Id }>(`/api/v1/commerce/memberships/${membershipId}/plan`, "POST", { planId })
}

export function requestMembershipPause(membershipId: Id, input: PauseRequestInput) {
  return apiSend<{ id: Id; status: string }>(`/api/v1/commerce/memberships/${membershipId}/pause`, "POST", input)
}
