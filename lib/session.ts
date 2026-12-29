import type { Session } from "@/lib/types"

const SESSION_KEY = "dit.session"
const TOKEN_KEY = "dit.auth.tokens"
const listeners = new Set<() => void>()

let cachedRaw: string | null | undefined
let cachedSession: Session | null = null

export type AuthTokens = { accessToken: string; refreshToken: string }

export function readSession(): Session | null {
  if (typeof window === "undefined") return null
  const raw = window.localStorage.getItem(SESSION_KEY)
  if (raw === cachedRaw) return cachedSession
  cachedRaw = raw
  try {
    cachedSession = raw ? (JSON.parse(raw) as Session) : null
  } catch {
    window.localStorage.removeItem(SESSION_KEY)
    cachedSession = null
  }
  return cachedSession
}

export function writeSession(session: Session | null) {
  if (session) {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    if (session.activeSiteId) window.localStorage.setItem("dit.activeSite", session.activeSiteId)
    if (session.impersonatingClientId) window.localStorage.setItem("dit.impersonate", session.impersonatingClientId)
    else window.localStorage.removeItem("dit.impersonate")
  } else {
    window.localStorage.removeItem(SESSION_KEY)
    window.localStorage.removeItem(TOKEN_KEY)
    window.localStorage.removeItem("dit.activeSite")
    window.localStorage.removeItem("dit.impersonate")
  }
  listeners.forEach((listener) => listener())
}

export function readTokens(): AuthTokens | null {
  return null
}

export function writeTokens(_tokens: AuthTokens | null) {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(TOKEN_KEY)
}

export function subscribeSession(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === SESSION_KEY) listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}
