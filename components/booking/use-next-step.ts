"use client"

import { useRouter } from "next/navigation"
import { useCallback } from "react"

import { BOOKING_STEPS, stepIndex, type StepKey } from "@/lib/booking/draft"

export function useNextStep(step: StepKey) {
  const router = useRouter()
  const next = BOOKING_STEPS[stepIndex(step) + 1]
  return useCallback(() => {
    if (next) router.push(next.path)
  }, [next, router])
}
