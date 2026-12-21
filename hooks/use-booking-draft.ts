"use client"

import { useCallback, useSyncExternalStore } from "react"

import { useHydrated } from "@/hooks/use-hydrated"
import type { BookingDraft } from "@/lib/booking/draft"
import { clearDraft, getServerDraft, readDraft, subscribeDraft, writeDraft } from "@/lib/booking/draft-store"

export function useBookingDraft() {
  const draft = useSyncExternalStore(subscribeDraft, readDraft, getServerDraft)
  const ready = useHydrated()
  const update = useCallback((change: (current: BookingDraft) => BookingDraft) => {
    writeDraft(change(readDraft()))
  }, [])
  return { draft, ready, update, reset: clearDraft }
}
