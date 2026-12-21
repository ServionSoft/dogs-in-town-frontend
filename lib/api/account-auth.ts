import { startSession } from "@/lib/api/auth"
import { ApiError, parseInput, request } from "@/lib/api/client"
import {
  consumeCode,
  findCredential,
  issueCode,
  setCredential,
  type CodePurpose,
} from "@/lib/mock/credentials"
import { getDb } from "@/lib/mock/db"
import type { Client } from "@/lib/types"
import {
  emailOnlySchema,
  passwordSignInSchema,
  registerSchema,
  setPasswordWithCodeSchema,
  verifyCodeSchema,
  type EmailOnlyInput,
  type PasswordSignInInput,
  type RegisterInput,
  type SetPasswordWithCodeInput,
  type VerifyCodeInput,
} from "@/lib/validation/auth"

const INVALID_CREDENTIALS = new ApiError("INVALID_CREDENTIALS", "Email or password is incorrect.")

/**
 * `devCode` stands in for the email the backend would send, so the demo can
 * finish the flow. The real API returns no code.
 */
export type CodeRequestResult = { devCode: string | null }

function assertCode(purpose: CodePurpose, email: string, code: string) {
  const check = consumeCode(purpose, email, code)
  if (check === "expired") throw new ApiError("CODE_EXPIRED", "That code has expired. Request a new one.")
  if (check === "invalid") throw new ApiError("INVALID_CODE", "That code isn't right. Check it and try again.")
}

export function signInWithPassword(input: PasswordSignInInput) {
  return request(() => {
    const { email, password } = parseInput(passwordSignInSchema, input)
    const credential = findCredential(email)
    if (!credential) throw INVALID_CREDENTIALS
    if (credential.password === null) {
      throw new ApiError(
        "ACCOUNT_NOT_CLAIMED",
        "You're already a Dogs in Town client. Claim your online account to set a password."
      )
    }
    if (credential.password !== password) throw INVALID_CREDENTIALS
    return startSession(credential.kind, credential.userId)
  })
}

/** Always succeeds for unknown emails so the response doesn't reveal which emails have accounts. */
export function requestSignInCode(input: EmailOnlyInput) {
  return request<CodeRequestResult>(() => {
    const { email } = parseInput(emailOnlySchema, input)
    const credential = findCredential(email)
    if (!credential || credential.password === null) return { devCode: null }
    return { devCode: issueCode("sign_in", email) }
  })
}

export function verifySignInCode(input: VerifyCodeInput) {
  return request(() => {
    const { email, code } = parseInput(verifyCodeSchema, input)
    assertCode("sign_in", email, code)
    const credential = findCredential(email)
    if (!credential) throw INVALID_CREDENTIALS
    return startSession(credential.kind, credential.userId)
  })
}

export function registerClient(input: RegisterInput) {
  return request(() => {
    const data = parseInput(registerSchema, input)
    const existing = findCredential(data.email)
    if (existing?.kind === "client" && existing.password === null) {
      throw new ApiError(
        "EXISTING_CLIENT",
        "This email is already on file from a previous visit. Claim your account instead of creating a new one."
      )
    }
    if (existing) throw new ApiError("EMAIL_IN_USE", "An account with this email already exists. Sign in instead.")

    const db = getDb()
    if (!db.sites.some((site) => site.id === data.homeSiteId)) {
      throw new ApiError("VALIDATION_ERROR", "Choose a valid location.")
    }
    const sequence = db.clients.length + 1
    const client: Client = {
      id: `client-${String(sequence).padStart(3, "0")}`,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      address: { line1: "", suburb: "", postcode: "", state: "NSW" },
      homeSiteId: data.homeSiteId,
      emergencyContact: { name: "", phone: "" },
      marketingConsent: false,
      photoConsent: false,
      acuityClientId: `mock-acuity-client-new-${sequence}`,
      createdAt: new Date().toISOString(),
      notes: "",
    }
    db.clients.push(client)
    setCredential(data.email, { userId: client.id, kind: "client", password: data.password })
    return startSession("client", client.id)
  })
}

export function requestClaimCode(input: EmailOnlyInput) {
  return request<CodeRequestResult>(() => {
    const { email } = parseInput(emailOnlySchema, input)
    const credential = findCredential(email)
    if (!credential || credential.kind !== "client") {
      throw new ApiError("NO_CLIENT_RECORD", "We couldn't find a client record for this email. Create a new account instead.")
    }
    if (credential.password !== null) {
      throw new ApiError("ALREADY_CLAIMED", "This account is already set up. Sign in or reset your password.")
    }
    return { devCode: issueCode("claim", email) }
  })
}

export function claimAccount(input: SetPasswordWithCodeInput) {
  return request(() => {
    const { email, code, password } = parseInput(setPasswordWithCodeSchema, input)
    assertCode("claim", email, code)
    const credential = findCredential(email)
    if (!credential) throw new ApiError("NO_CLIENT_RECORD", "We couldn't find a client record for this email.")
    setCredential(email, { ...credential, password })
    return startSession(credential.kind, credential.userId)
  })
}

export function requestPasswordReset(input: EmailOnlyInput) {
  return request<CodeRequestResult>(() => {
    const { email } = parseInput(emailOnlySchema, input)
    const credential = findCredential(email)
    if (!credential || credential.password === null) return { devCode: null }
    return { devCode: issueCode("reset", email) }
  })
}

export function resetPassword(input: SetPasswordWithCodeInput) {
  return request(() => {
    const { email, code, password } = parseInput(setPasswordWithCodeSchema, input)
    assertCode("reset", email, code)
    const credential = findCredential(email)
    if (!credential) throw new ApiError("INVALID_CODE", "That reset link is no longer valid.")
    setCredential(email, { ...credential, password })
    return { email }
  })
}
