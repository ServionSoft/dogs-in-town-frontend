"use client"

import { LogOutIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Spinner } from "@/components/ui/spinner"
import { useApi } from "@/hooks/use-api"
import { useSession } from "@/hooks/use-session"
import { listDemoAccounts, signInAsClient, signInAsStaff, signOut } from "@/lib/api/auth"
import { getReportFilters, setManagerReportScope } from "@/lib/api/reports"
import { ApiError } from "@/lib/api/client"
import { errorMessage } from "@/lib/api/errors"
import { homeForRole } from "@/lib/navigation"
import { ROLE_LABELS } from "@/lib/permissions"
import type { Session } from "@/lib/types"

type AccountOption = {
  id: string
  title: string
  subtitle: string
  detail: string
  badge: string
  signIn: () => Promise<Session>
}

export function LoginAsPanel({ nextPath }: { nextPath: string | null }) {
  const router = useRouter()
  const { session } = useSession()
  const [pendingId, setPendingId] = useState<string | null>(null)
  const accounts = useApi("demo-accounts", listDemoAccounts)

  async function handleSignIn(option: AccountOption) {
    setPendingId(option.id)
    try {
      const next = await option.signIn()
      toast.success(`Signed in as ${next.displayName}`)
      router.push(nextPath ?? homeForRole(next.role))
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Couldn't sign in.")
      setPendingId(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {session ? (
        <Card>
          <CardHeader>
            <CardTitle>Currently signed in</CardTitle>
            <CardDescription>
              {session.displayName} · {ROLE_LABELS[session.role]}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Button variant="outline" onClick={signOut}>
              <LogOutIcon data-icon="inline-start" />
              Sign out
            </Button>
            {session.role === "manager" ? <ManagerScopeSwitch /> : null}
          </CardContent>
        </Card>
      ) : null}

      <QueryState {...accounts} onRetry={accounts.reload}>
        {({ staff, clients }) => (
          <>
            <AccountGroup
              title="Staff"
              description="Shared shop logins, groomers, driver, site leads and admin."
              pendingId={pendingId}
              onSelect={handleSignIn}
              options={staff.map((user) => ({
                id: user.id,
                title: user.name,
                subtitle: user.email,
                detail: user.siteIds.length === 5 ? "All sites" : user.siteIds.join(", "),
                badge: ROLE_LABELS[user.role],
                signIn: () => signInAsStaff(user.id),
              }))}
            />
            <AccountGroup
              title="Clients"
              description={
                'The first 12 generated clients. "Not claimed" clients exist in Acuity but have no portal password yet; use them to test the claim flow.'
              }
              pendingId={pendingId}
              onSelect={handleSignIn}
              options={clients.map((client) => ({
                id: client.id,
                title: client.name,
                subtitle: client.email,
                detail: client.dogNames.join(", ") || "No dogs yet",
                badge: client.hasPortalAccount ? "Client" : "Not claimed",
                signIn: () => signInAsClient(client.id),
              }))}
            />
          </>
        )}
      </QueryState>
    </div>
  )
}

type AccountGroupProps = {
  title: string
  description: string
  options: AccountOption[]
  pendingId: string | null
  onSelect: (option: AccountOption) => void
}

function AccountGroup({ title, description, options, pendingId, onSelect }: AccountGroupProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <Button
            key={option.id}
            variant="outline"
            className="h-auto justify-between gap-3 py-2 text-left whitespace-normal"
            disabled={pendingId !== null}
            onClick={() => onSelect(option)}
          >
            <span className="flex min-w-0 flex-col">
              <span className="font-medium">{option.title}</span>
              <span className="truncate font-mono text-xs text-muted-foreground">{option.subtitle}</span>
              <span className="truncate text-xs text-muted-foreground">{option.detail}</span>
            </span>
            {pendingId === option.id ? <Spinner /> : <Badge variant="secondary">{option.badge}</Badge>}
          </Button>
        ))}
      </CardContent>
    </Card>
  )
}

function ManagerScopeSwitch() {
  const scope = useApi("manager-report-scope", getReportFilters)
  return (
    <QueryState data={scope.data} loading={scope.loading} error={scope.error} onRetry={scope.reload}>
      {(data) =>
        data.managerScope == null ? null : (
          <div className="flex items-center gap-2">
            <Switch
              checked={data.managerScope === "all"}
              onCheckedChange={(checked) => {
                void setManagerReportScope(checked === true)
                  .then(() => scope.reload())
                  .catch((error: unknown) => toast.error(errorMessage(error)))
              }}
            />
            <Label>All sites for managers</Label>
          </div>
        )
      }
    </QueryState>
  )
}
