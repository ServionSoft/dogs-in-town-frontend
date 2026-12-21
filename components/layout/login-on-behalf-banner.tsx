"use client"

import { UserRoundCogIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useApi } from "@/hooks/use-api"
import { useSession } from "@/hooks/use-session"
import { endLoginOnBehalf } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"
import { getMyAccount } from "@/lib/api/clients"

export function LoginOnBehalfBanner() {
  const { session } = useSession()
  const router = useRouter()
  const [ending, setEnding] = useState(false)
  const clientId = session?.impersonatingClientId ?? null
  const { data } = useApi(clientId ? `lob-account:${clientId}` : null, getMyAccount)

  if (!session || !clientId) return null

  async function handleEnd() {
    setEnding(true)
    try {
      await endLoginOnBehalf()
      router.push("/staff/clients")
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Couldn't end the session.")
      setEnding(false)
    }
  }

  const clientName = data ? `${data.client.firstName} ${data.client.lastName}` : "a client"

  return (
    <div className="bg-warning text-warning-foreground" role="status">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-2 text-sm">
        <UserRoundCogIcon className="size-4 shrink-0" />
        <span className="flex-1">
          <strong>{session.displayName}</strong> is acting on behalf of <strong>{clientName}</strong>. Actions
          are recorded in the audit log.
        </span>
        <Button size="sm" variant="outline" onClick={handleEnd} disabled={ending}>
          {ending ? <Spinner data-icon="inline-start" /> : null}
          Return to back office
        </Button>
      </div>
    </div>
  )
}
