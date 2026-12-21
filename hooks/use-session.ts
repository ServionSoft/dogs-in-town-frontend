"use client"

import { useSyncExternalStore } from "react"

import { useHydrated } from "@/hooks/use-hydrated"
import { readSession, subscribeSession } from "@/lib/session"

export function useSession() {
  const session = useSyncExternalStore(subscribeSession, readSession, () => null)
  const ready = useHydrated()
  return { session, ready }
}
