"use client"

import { usePathname, useRouter } from "next/navigation"
import { useEffect, type ReactNode } from "react"

import { Forbidden } from "@/components/layout/forbidden"
import { Spinner } from "@/components/ui/spinner"
import { useSession } from "@/hooks/use-session"
import { refreshSessionFromServer } from "@/lib/api/auth"
import { homeForRole, SIGN_IN_PATH, withNext } from "@/lib/navigation"
import { writeSession } from "@/lib/session"
import type { Session } from "@/lib/types"

type RequireSessionProps = {
  allow: (session: Session) => boolean
  children: ReactNode
}

/** UX-only gate; every service call re-checks the session and capabilities. */
export function RequireSession({ allow, children }: RequireSessionProps) {
  const { session, ready } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const signedOut = ready && !session

  useEffect(() => {
    if (signedOut) router.replace(withNext(SIGN_IN_PATH, pathname))
  }, [signedOut, pathname, router])

  useEffect(() => {
    if (!ready || !session) return
    void refreshSessionFromServer()
      .then((next) => writeSession({ ...session, ...next, activeSiteId: session.activeSiteId ?? next.activeSiteId }))
      .catch(() => undefined)
  }, [ready, session?.userId])

  if (!ready || !session) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Spinner className="size-6" />
      </div>
    )
  }
  if (!allow(session)) {
    return (
      <div className="flex min-h-svh items-center justify-center p-4">
        <Forbidden homeHref={homeForRole(session.role)} />
      </div>
    )
  }
  return children
}
