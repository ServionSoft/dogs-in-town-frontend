"use client"

import { useCallback, useEffect, useEffectEvent, useState } from "react"

import { ApiError } from "@/lib/api/client"

type Settled<T> = { requestKey: string; data?: T; error?: ApiError }

function toApiError(error: unknown) {
  if (error instanceof ApiError) return error
  return new ApiError("UNKNOWN", "Something went wrong. Please try again.")
}

/**
 * Loads data for a cache key. Pass `null` as the key to skip loading
 * (for example while waiting for the session).
 */
export function useApi<T>(key: string | null, loader: () => Promise<T>) {
  const [reloadToken, setReloadToken] = useState(0)
  const [settled, setSettled] = useState<Settled<T> | null>(null)
  const requestKey = key === null ? null : `${key}#${reloadToken}`
  const load = useEffectEvent(loader)

  useEffect(() => {
    if (requestKey === null) return
    let active = true
    load().then(
      (data) => {
        if (active) setSettled({ requestKey, data })
      },
      (error: unknown) => {
        if (active) setSettled({ requestKey, error: toApiError(error) })
      }
    )
    return () => {
      active = false
    }
  }, [requestKey])

  const reload = useCallback(() => setReloadToken((token) => token + 1), [])
  const isCurrent = settled !== null && settled.requestKey === requestKey

  return {
    data: isCurrent ? settled.data : undefined,
    error: isCurrent ? settled.error : undefined,
    loading: requestKey !== null && !isCurrent,
    reload,
  }
}
