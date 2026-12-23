import { apiSend, apiUpload } from "@/lib/api/http"
import type { Id } from "@/lib/types"
import type { PauseRequestInput } from "@/lib/validation/account"

export function changeMyMembershipPlan(membershipId: Id, planId: Id) {
  return apiSend<{ id: Id; planId: Id }>(`/api/v1/commerce/memberships/${membershipId}/plan`, "POST", { planId })
}

export async function uploadPauseProof(membershipId: Id, file: File) {
  return apiUpload<{ id: Id; fileName: string }>(`/api/v1/files/memberships/${membershipId}/pause-proof`, file)
}

export function requestMembershipPause(membershipId: Id, input: PauseRequestInput & { proofFileId: string }) {
  return apiSend<{ id: Id; status: string }>(`/api/v1/commerce/memberships/${membershipId}/pause`, "POST", input)
}

export function requestPackageExtension(passId: Id, reason: string) {
  return apiSend<{ id: Id; status: string }>(`/api/v1/commerce/packages/${passId}/extend`, "POST", { reason })
}

export function cancelMyMembership(membershipId: Id) {
  return apiSend<{ id: Id; status: string }>(`/api/v1/commerce/memberships/${membershipId}/cancel`, "POST", {})
}
