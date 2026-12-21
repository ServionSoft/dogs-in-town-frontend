"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { useApi } from "@/hooks/use-api"
import { listDemoAccounts, signInAsClient, signInAsStaff, type DemoClientAccount } from "@/lib/api/auth"
import { errorMessage } from "@/lib/api/errors"
import { PAGE_INVENTORY, UAT_SCRIPTS, type UatScript } from "@/lib/demo/uat-scripts"

export function DemoGuide() {
  const accounts = useApi("demo-guide-accounts", listDemoAccounts)
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Demo guide"
        description="Twelve walkthroughs from the functional requirements, UAT-01 to UAT-12. Each one opens the pages that demonstrate that scenario. Client sign-off of the inventory is the CP5 review."
      />
      <QueryState data={accounts.data} loading={accounts.loading} error={accounts.error} onRetry={accounts.reload}>
        {(data) => (
          <div className="flex flex-col gap-4">
            {UAT_SCRIPTS.map((script) => (
              <ScriptCard key={script.id} script={script} clients={data.clients} />
            ))}
          </div>
        )}
      </QueryState>
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-xl font-semibold">Page inventory</h2>
        <p className="text-sm text-muted-foreground">Every route below is a real page. Unknown staff, admin and public paths still show the planned-route placeholder.</p>
        {PAGE_INVENTORY.map((group) => (
          <div key={group.group} className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">{group.group}</h3>
            <ul className="flex flex-col gap-1 text-sm">
              {group.routes.map((route) => (
                <li key={route} className="flex items-center justify-between gap-3 border-b py-1">
                  <span className="font-mono text-xs">{route}</span>
                  <span className="text-muted-foreground">Built</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  )
}

function ScriptCard({
  script,
  clients,
}: {
  script: UatScript
  clients: DemoClientAccount[]
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const client = clients.find((item) => item.hasPortalAccount === (script.signIn.kind === "client" ? script.signIn.portal : false))
  const who =
    script.signIn.kind === "staff"
      ? script.signIn.name
      : script.signIn.kind === "client"
        ? client ? `${client.name} · ${client.email}` : "A seeded client"
        : "Signed out"

  async function start() {
    setPending(true)
    try {
      if (script.signIn.kind === "staff") await signInAsStaff(script.signIn.userId)
      if (script.signIn.kind === "client" && script.signIn.portal) {
        if (!client) {
          toast.error("No claimed client is seeded.")
          setPending(false)
          return
        }
        await signInAsClient(client.id)
      }
      router.push(script.steps[0]?.href ?? "/")
    } catch (error) {
      toast.error(errorMessage(error))
      setPending(false)
    }
  }

  return (
    <article className="flex flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-heading text-lg font-semibold">
            {script.id} · {script.title}
          </h2>
          <p className="text-sm text-muted-foreground">{who}</p>
        </div>
        <Button className="w-fit" disabled={pending} onClick={() => void start()}>
          {script.signIn.kind === "none" || (script.signIn.kind === "client" && !script.signIn.portal) ? "Open first step" : "Sign in and start"}
        </Button>
      </div>
      <p className="text-sm">{script.scenario}</p>
      <ol className="flex flex-col gap-1 text-sm">
        {script.steps.map((step, index) => (
          <li key={step.href}>
            <Link className="underline-offset-4 hover:underline" href={step.href}>
              {index + 1}. {step.label}
            </Link>
          </li>
        ))}
      </ol>
    </article>
  )
}
