import { apiSend } from "@/lib/api/http"
import { writeSession, writeTokens } from "@/lib/session"
import type { Session } from "@/lib/types"
import type {
  EmailOnlyInput,
  PasswordSignInInput,
  RegisterInput,
  SetPasswordWithCodeInput,
  VerifyCodeInput,
} from "@/lib/validation/auth"

export type CodeRequestResult = { devCode: string | null }

type AuthPayload = { session: Session; accessToken: string; refreshToken: string }

function storeAuth(payload: AuthPayload) {
  writeTokens({ accessToken: payload.accessToken, refreshToken: payload.refreshToken })
  writeSession(payload.session)
  return payload.session
}

export async function signInWithPassword(input: PasswordSignInInput) {
  return storeAuth(await apiSend<AuthPayload>("/api/v1/auth/login", "POST", input))
}

export function requestSignInCode(input: EmailOnlyInput) {
  return apiSend<CodeRequestResult>("/api/v1/auth/email-code/request", "POST", input)
}

export async function verifySignInCode(input: VerifyCodeInput) {
  return storeAuth(await apiSend<AuthPayload>("/api/v1/auth/email-code/verify", "POST", input))
}

export async function registerClient(input: RegisterInput) {
  return storeAuth(await apiSend<AuthPayload>("/api/v1/auth/register", "POST", input))
}

export function requestClaimCode(input: EmailOnlyInput) {
  return apiSend<CodeRequestResult>("/api/v1/auth/claim/request", "POST", input)
}

export async function claimAccount(input: SetPasswordWithCodeInput) {
  return storeAuth(await apiSend<AuthPayload>("/api/v1/auth/claim", "POST", input))
}

export function requestPasswordReset(input: EmailOnlyInput) {
  return apiSend<CodeRequestResult>("/api/v1/auth/password-reset/request", "POST", input)
}

export function resetPassword(input: SetPasswordWithCodeInput) {
  return apiSend<{ email: string }>("/api/v1/auth/password-reset", "POST", input)
}
