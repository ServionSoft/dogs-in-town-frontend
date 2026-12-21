"use client"

import { useSyncExternalStore } from "react"

function subscribeNothing() {
  return () => {}
}

/** False during server render and hydration, before browser storage can be read. */
export function useHydrated() {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  )
}
