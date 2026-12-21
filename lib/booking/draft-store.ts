import { EMPTY_DRAFT, type BookingDraft } from "@/lib/booking/draft"

const DRAFT_KEY = "dit.booking.draft"
const listeners = new Set<() => void>()

let cachedRaw: string | null | undefined
let cachedDraft: BookingDraft = EMPTY_DRAFT

/** Kept in sessionStorage so a refresh keeps progress but a new tab starts fresh. */
export function readDraft(): BookingDraft {
  if (typeof window === "undefined") return EMPTY_DRAFT
  const raw = window.sessionStorage.getItem(DRAFT_KEY)
  if (raw === cachedRaw) return cachedDraft
  cachedRaw = raw
  try {
    const parsed = raw ? (JSON.parse(raw) as BookingDraft) : null
    cachedDraft = parsed?.version === EMPTY_DRAFT.version ? { ...EMPTY_DRAFT, ...parsed } : EMPTY_DRAFT
  } catch {
    window.sessionStorage.removeItem(DRAFT_KEY)
    cachedDraft = EMPTY_DRAFT
  }
  return cachedDraft
}

export function writeDraft(draft: BookingDraft) {
  window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
  listeners.forEach((listener) => listener())
}

export function clearDraft() {
  window.sessionStorage.removeItem(DRAFT_KEY)
  listeners.forEach((listener) => listener())
}

export function subscribeDraft(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getServerDraft() {
  return EMPTY_DRAFT
}
