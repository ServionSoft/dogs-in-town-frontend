"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { Forbidden } from "@/components/layout/forbidden"
import { Spinner } from "@/components/ui/spinner"
import { useSession } from "@/hooks/use-session"
import { backofficeNavFor, homeForRole } from "@/lib/navigation"

/** Sends a section index (e.g. /staff, /admin) to the first page the role can open. */
export function SectionRedirect({ prefix }: { prefix: string }) {
  const { session } = useSession()
  const router = useRouter()
  const target = backofficeNavFor(session?.role)
    .flatMap((group) => group.items)
    .find((item) => item.href.startsWith(`${prefix}/`))?.href

  useEffect(() => {
    if (target) router.replace(target)
  }, [target, router])

  if (session && !target) return <Forbidden homeHref={homeForRole(session.role)} />
  return (
    <div className="flex justify-center py-20">
      <Spinner className="size-6" />
    </div>
  )
}
