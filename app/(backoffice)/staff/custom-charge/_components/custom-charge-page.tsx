"use client"

import { CheckIcon, SearchIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField } from "@/components/backoffice/labelled-field"
import { MoneyInput } from "@/components/backoffice/money-input"
import { OptionSelect } from "@/components/backoffice/option-select"
import { CardSection } from "@/components/checkout/card-section"
import { ThreeDsDialog } from "@/components/checkout/three-ds-dialog"
import { DataTable, type Column } from "@/components/shared/data-table"
import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useApi } from "@/hooks/use-api"
import { useHostedPayment } from "@/hooks/use-hosted-payment"
import { useSession } from "@/hooks/use-session"
import {
  chargeCustomAmount,
  completeCustomCharge,
  getCustomChargeClient,
  listCustomChargeSites,
  listRecentCustomCharges,
  searchChargeableClients,
  type CustomChargeClient,
  type CustomChargeRow,
} from "@/lib/api/custom-charges"
import { errorMessage } from "@/lib/api/errors"
import { formatDateTime, formatMoney } from "@/lib/format"
import { PAYMENT_STATUS } from "@/lib/status"
import { cn } from "@/lib/utils"

const HISTORY_COLUMNS: Column<CustomChargeRow>[] = [
  { key: "when", header: "When", cell: (row) => formatDateTime(row.createdAt) },
  { key: "client", header: "Client", cell: (row) => <span className="font-medium">{row.clientName}</span> },
  { key: "site", header: "Location", cell: (row) => row.siteName },
  { key: "amount", header: "Amount", className: "text-right", cell: (row) => <Money cents={row.amountCents} /> },
  { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} map={PAYMENT_STATUS} /> },
  { key: "reason", header: "Reason", cell: (row) => <span className="text-muted-foreground">{row.reason}</span> },
  { key: "staff", header: "By", cell: (row) => row.staffName },
]

export function CustomChargePage() {
  const [query, setQuery] = useState("")
  const [clientId, setClientId] = useState<string | null>(null)
  const matches = useApi(query.trim().length >= 2 ? `custom-charge-search:${query.trim()}` : null, () => searchChargeableClients(query))
  const client = useApi(clientId ? `custom-charge-client:${clientId}` : null, () => getCustomChargeClient(clientId as string))
  const history = useApi("custom-charge-history", listRecentCustomCharges)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Custom charge"
        description="Charge any amount to any client's card, for example a lost lead or an extra service. A reason is required and every charge goes in the audit log."
      />
      <AdminSection title="Client" description="Search by name or email, then pick the client to charge.">
        <InputGroup className="max-w-md">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name or email" aria-label="Find a client" />
        </InputGroup>
        {query.trim().length >= 2 ? (
          <QueryState data={matches.data} loading={matches.loading} error={matches.error} onRetry={matches.reload}>
            {(rows) =>
              rows.length === 0 ? (
                <p className="text-sm text-muted-foreground">No clients match.</p>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {rows.map((row) => {
                    const chosen = row.id === clientId
                    return (
                      <li key={row.id}>
                        <button
                          type="button"
                          aria-pressed={chosen}
                          onClick={() => setClientId(row.id)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-muted",
                            chosen && "border-primary bg-primary/5"
                          )}
                        >
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate font-medium">{row.name}</span>
                            <span className="truncate text-xs text-muted-foreground">{row.email}</span>
                          </span>
                          {chosen ? <CheckIcon className="size-4 text-primary" aria-hidden /> : null}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )
            }
          </QueryState>
        ) : null}
      </AdminSection>
      {clientId ? (
        <QueryState data={client.data} loading={client.loading} error={client.error} onRetry={client.reload}>
          {(data) => (
            <ChargeForm
              key={data.id}
              client={data}
              onCharged={() => {
                history.reload()
                setClientId(null)
                setQuery("")
              }}
            />
          )}
        </QueryState>
      ) : null}
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-lg font-semibold">Recent custom charges</h2>
        <QueryState data={history.data} loading={history.loading} error={history.error} onRetry={history.reload}>
          {(rows) => <DataTable columns={HISTORY_COLUMNS} rows={rows} rowKey={(row) => row.id} empty="No custom charges yet." />}
        </QueryState>
      </section>
    </div>
  )
}

function ChargeForm({ client, onCharged }: { client: CustomChargeClient; onCharged: () => void }) {
  const { session } = useSession()
  const sites = useApi("custom-charge-sites", listCustomChargeSites)
  const [siteId, setSiteId] = useState<string | null>(null)
  const [dollars, setDollars] = useState("")
  const [reason, setReason] = useState("")
  const payment = useHostedPayment(client.savedCards, false)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()
  const [challenge, setChallenge] = useState<{ id: string; amountCents: number } | null>(null)

  const siteItems = (sites.data ?? []).map((site) => ({ value: site.id, label: site.name }))
  const defaultSite =
    siteItems.find((item) => item.value === session?.activeSiteId)?.value ??
    siteItems.find((item) => item.value === client.homeSiteId)?.value ??
    siteItems[0]?.value ??
    ""
  const chosenSite = siteId ?? defaultSite

  function done(amountCents: number) {
    toast.success(`Charged ${formatMoney(amountCents)} to ${client.name}`)
    onCharged()
  }

  async function charge() {
    const choice = payment.readCard()
    if (!choice) {
      setFailure(payment.cardError)
      return
    }
    setPending(true)
    setFailure(undefined)
    try {
      const result = await chargeCustomAmount({ clientId: client.id, siteId: chosenSite, amount: dollars, reason }, choice)
      if (result.outcome === "requires_checkout") return
      if (result.outcome === "requires_action") {
        setChallenge({ id: result.challengeId, amountCents: result.amountCents })
        return
      }
      done(result.amountCents)
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  async function decide(approved: boolean) {
    if (!challenge) return
    setPending(true)
    try {
      const result = await completeCustomCharge(challenge.id, approved)
      setChallenge(null)
      done(result.amountCents)
    } catch (error) {
      setChallenge(null)
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <AdminSection title={`Charge ${client.name}`} description={client.email}>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabelledField id="custom-site" label="Location">
            <QueryState data={sites.data} loading={sites.loading} error={sites.error} onRetry={sites.reload}>
              {() => <OptionSelect id="custom-site" items={siteItems} value={chosenSite} onChange={setSiteId} />}
            </QueryState>
          </LabelledField>
          <LabelledField id="custom-amount" label="Amount">
            <MoneyInput id="custom-amount" value={dollars} onChange={setDollars} className="w-full" />
          </LabelledField>
        </div>
        <LabelledField id="custom-reason" label="Reason" description="Required. The client sees this on their receipt.">
          <Textarea id="custom-reason" value={reason} onChange={(event) => setReason(event.target.value)} rows={3} />
        </LabelledField>
      </AdminSection>
      <AdminSection
        title="Card"
        footer={
          <Button disabled={pending} onClick={() => void charge()}>
            {pending ? <Spinner data-icon="inline-start" /> : null}
            Charge {dollars.trim() ? `$${dollars.trim()}` : ""}
          </Button>
        }
      >
        <CardSection
          savedCards={client.savedCards}
          cardChoice={payment.cardChoice}
          onCardChoiceChange={payment.setCardChoice}
          hostedToken={payment.hostedToken}
          onHostedToken={payment.setHostedToken}
          save={false}
          onSaveChange={() => undefined}
          description="The payment method is used for this charge only and is not saved."
          saveCard="never"
        />
        {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
      </AdminSection>
      <ThreeDsDialog open={challenge !== null} amountCents={challenge?.amountCents ?? 0} pending={pending} onDecision={decide} />
    </div>
  )
}
