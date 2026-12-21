import { getDb } from "@/lib/mock/db"
import type { Id } from "@/lib/types"

/** Shared password for every seeded portal account. Mock only; not a secret. */
export const DEMO_PASSWORD = "dogs-demo-1"

const CODE_TTL_MS = 10 * 60_000

export type CodePurpose = "sign_in" | "claim" | "reset"

type Credential = {
  userId: Id
  kind: "client" | "staff"
  /** Null for Acuity clients who have not claimed a portal account yet. */
  password: string | null
}

type PendingCode = { code: string; expiresAt: number }

let credentials: Map<string, Credential> | null = null
const pendingCodes = new Map<string, PendingCode>()

/**
 * Plain-text passwords exist only in this browser-memory mock so the demo can
 * sign in; the real backend stores argon2/bcrypt hashes.
 */
function store() {
  if (credentials) return credentials
  const db = getDb()
  credentials = new Map()
  db.staffUsers.forEach((user) => {
    credentials?.set(user.email.toLowerCase(), { userId: user.id, kind: "staff", password: DEMO_PASSWORD })
  })
  db.clients.forEach((client, index) => {
    credentials?.set(client.email.toLowerCase(), {
      userId: client.id,
      kind: "client",
      password: index % 4 === 3 ? null : DEMO_PASSWORD,
    })
  })
  return credentials
}

export function findCredential(email: string) {
  return store().get(email.toLowerCase()) ?? null
}

export function setCredential(email: string, credential: Credential) {
  store().set(email.toLowerCase(), credential)
}

export function issueCode(purpose: CodePurpose, email: string) {
  const code = String(Math.floor(100000 + Math.random() * 900000))
  pendingCodes.set(`${purpose}:${email.toLowerCase()}`, { code, expiresAt: Date.now() + CODE_TTL_MS })
  return code
}

export type CodeCheck = "valid" | "invalid" | "expired"

/** Codes are single-use: a valid check consumes the code. */
export function consumeCode(purpose: CodePurpose, email: string, code: string): CodeCheck {
  const key = `${purpose}:${email.toLowerCase()}`
  const pending = pendingCodes.get(key)
  if (!pending || pending.code !== code) return "invalid"
  pendingCodes.delete(key)
  return pending.expiresAt < Date.now() ? "expired" : "valid"
}
