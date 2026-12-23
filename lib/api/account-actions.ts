import { apiGet, apiSend } from "@/lib/api/http"
import type { ClientOverview } from "@/lib/api/clients"
import type { ChangePasswordInput, ProfileInput } from "@/lib/validation/account"

export async function updateMyProfile(input: ProfileInput) {
  const client = await apiSend<ClientOverview["client"]>("/api/v1/customers/me", "PATCH", input)
  return { id: client.id }
}

export function changeMyPassword(input: ChangePasswordInput) {
  return apiSend<{ updated: true }>("/api/v1/auth/password", "POST", input)
}

export function deactivateMyAccount() {
  return apiSend<{ active: false }>("/api/v1/customers/me/deactivate", "POST")
}

export async function redeemGiftCard(code: string) {
  const result = await apiSend<{ balanceCents: number }>("/api/v1/commerce/gift-cards/redeem", "POST", { code })
  return { amountCents: result.balanceCents, code }
}

export function getAccountAfterSave() {
  return apiGet<ClientOverview>("/api/v1/customers/me")
}
