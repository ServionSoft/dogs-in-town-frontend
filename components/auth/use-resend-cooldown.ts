"use client"

import { useEffect, useState } from "react"

/** Seconds left before another code may be requested; mirrors the backend rate limit. */
export function useResendCooldown(seconds = 30) {
  const [remaining, setRemaining] = useState(seconds)

  useEffect(() => {
    if (remaining <= 0) return
    const timer = setTimeout(() => setRemaining((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [remaining])

  return { remaining, restart: () => setRemaining(seconds) }
}
