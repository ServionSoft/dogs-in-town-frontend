"use client"

import { useRouter } from "next/navigation"
import { useCallback } from "react"
import { toast } from "sonner"

import { homeForRole } from "@/lib/navigation"
import type { Session } from "@/lib/types"

export function useCompleteSignIn(nextPath: string | null) {
  const router = useRouter()
  return useCallback(
    (session: Session) => {
      toast.success(`Welcome, ${session.displayName.split(" ")[0]}`)
      router.replace(nextPath ?? homeForRole(session.role))
    },
    [nextPath, router]
  )
}
