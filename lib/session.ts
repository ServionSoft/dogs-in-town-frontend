import type { Session } from "@/lib/types"

const SESSION_KEY = "dit.mock.session"
const listeners = new Set<() => void>()

let cachedRaw: string | null | undefined
let cachedSession: Session | null = null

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
  } else {
    window.localStorage.removeItem(SESSION_KEY)
  }
  listeners.forEach((listener) => listener())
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
