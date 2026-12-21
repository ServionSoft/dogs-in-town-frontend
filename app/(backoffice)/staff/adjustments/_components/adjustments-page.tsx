"use client"

import { CheckIcon, SearchIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField } from "@/components/backoffice/labelled-field"
import { MoneyInput } from "@/components/backoffice/money-input"
import { OptionSelect } from "@/components/backoffice/option-select"
import { DataTable, type Column } from "@/components/shared/data-table"
import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Textarea } from "@/components/ui/textarea"
import { useApi } from "@/hooks/use-api"
import { useSession } from "@/hooks/use-session"
import {
  adjustWallet,
  issueCredit,
  listAdjustmentHistory,
  listRefundablePayments,
  refundPayment,
} from "@/lib/api/adjustments"
import { errorMessage } from "@/lib/api/errors"
import { searchClients } from "@/lib/api/clients"
import { formatDateTime, formatMoney, formatPaymentType } from "@/lib/format"
import { can } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { ADJUSTMENT_REASONS } from "@/lib/validation/staff-ops"

type ReasonCode = (typeof ADJUSTMENT_REASONS)[number]["id"]
type HistoryRow = Awaited<ReturnType<typeof listAdjustmentHistory>>[number]

const REASONS = ADJUSTMENT_REASONS.map((reason) => ({ value: reason.id as ReasonCode, label: reason.label }))

const DIRECTIONS = [
  { value: "credit" as const, label: "Add to wallet" },
  { value: "debit" as const, label: "Take from wallet" },
]

const HISTORY_COLUMNS: Column<HistoryRow>[] = [
  { key: "when", header: "When", cell: (row) => formatDateTime(row.createdAt) },
  { key: "client", header: "Client", cell: (row) => <span className="font-medium">{row.clientName}</span> },
  { key: "kind", header: "Type", cell: (row) => <Badge variant="secondary" className="capitalize">{row.kind}</Badge> },
  { key: "amount", header: "Amount", className: "text-right", cell: (row) => <Money cents={row.amountCents} /> },
  { key: "reason", header: "Reason", cell: (row) => <span className="text-muted-foreground">{row.reason}</span> },
]

export function AdjustmentsPage() {
  const { session } = useSession()
  const [query, setQuery] = useState("")
  const [clientId, setClientId] = useState<string | null>(null)
  const siteId = session?.activeSiteId ?? null
  const matches = useApi(siteId && query.trim().length >= 2 ? `adjust-search:${siteId}:${query}` : null, () =>
    searchClients({ query, siteId: siteId ?? undefined })
  )
  const history = useApi(siteId ? `adjust-history:${siteId}` : null, () => listAdjustmentHistory())
  const payments = useApi(clientId ? `adjust-pay:${clientId}` : null, () => listRefundablePayments(clientId as string))
  const canRefund = session ? can(session.role, "payments.refund") : false

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Adjustments" description="Credits, refunds and wallet corrections. Every change needs a reason." />
      <AdminSection title="Client" description="Search, then pick the client to adjust.">
        <InputGroup className="max-w-md">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name" aria-label="Find a client" />
        </InputGroup>
        {query.trim().length >= 2 ? (
          <QueryState data={matches.data} loading={matches.loading} error={matches.error} onRetry={matches.reload}>
            {(data) =>
              data.items.length === 0 ? (
                <p className="text-sm text-muted-foreground">No clients match.</p>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {data.items.map((client) => {
                    const chosen = client.id === clientId
                    return (
                      <li key={client.id}>
                        <button
                          type="button"
                          aria-pressed={chosen}
                          onClick={() => setClientId(client.id)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-muted",
                            chosen && "border-primary bg-primary/5"
                          )}
                        >
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate font-medium">{client.name}</span>
                            <span className="truncate text-xs text-muted-foreground">{client.email}</span>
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
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <CreditForm clientId={clientId} onDone={() => history.reload()} />
          <AdjustForm clientId={clientId} onDone={() => history.reload()} />
          {canRefund ? (
            <RefundForm
              payments={payments.data ?? []}
              onDone={() => {
                payments.reload()
                history.reload()
              }}
            />
          ) : null}
        </div>
      ) : null}
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-lg font-semibold">Recent changes</h2>
        <QueryState data={history.data} loading={history.loading} error={history.error} onRetry={history.reload}>
          {(rows) => <DataTable columns={HISTORY_COLUMNS} rows={rows} rowKey={(row) => row.id} empty="No credits or refunds yet." />}
        </QueryState>
      </section>
    </div>
  )
}

type ReasonFieldsProps = { idPrefix: string; reason: ReasonCode; note: string; onReason: (value: ReasonCode) => void; onNote: (value: string) => void }

function ReasonFields({ idPrefix, reason, note, onReason, onNote }: ReasonFieldsProps) {
  return (
    <>
      <LabelledField id={`${idPrefix}-reason`} label="Reason">
        <OptionSelect id={`${idPrefix}-reason`} items={REASONS} value={reason} onChange={onReason} />
      </LabelledField>
      <LabelledField id={`${idPrefix}-note`} label="What happened">
        <Textarea id={`${idPrefix}-note`} value={note} onChange={(event) => onNote(event.target.value)} rows={3} />
      </LabelledField>
    </>
  )
}

function CreditForm({ clientId, onDone }: { clientId: string; onDone: () => void }) {
  const [dollars, setDollars] = useState("")
  const [reason, setReason] = useState<ReasonCode>("goodwill")
  const [note, setNote] = useState("")
  const [pending, setPending] = useState(false)

  async function submit() {
    setPending(true)
    try {
      await issueCredit({ clientId, amount: dollars, reasonCode: reason, note })
      toast.success("Credit issued")
      setDollars("")
      setNote("")
      onDone()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Issue credit"
      description="Adds credit the client can spend at checkout."
      footer={
        <Button disabled={pending} onClick={() => void submit()}>
          Issue credit
        </Button>
      }
    >
      <LabelledField id="credit-amount" label="Amount">
        <MoneyInput id="credit-amount" value={dollars} onChange={setDollars} className="w-40" />
      </LabelledField>
      <ReasonFields idPrefix="credit" reason={reason} note={note} onReason={setReason} onNote={setNote} />
    </AdminSection>
  )
}

function AdjustForm({ clientId, onDone }: { clientId: string; onDone: () => void }) {
  const [dollars, setDollars] = useState("")
  const [direction, setDirection] = useState<"credit" | "debit">("credit")
  const [reason, setReason] = useState<ReasonCode>("goodwill")
  const [note, setNote] = useState("")
  const [pending, setPending] = useState(false)

  async function submit() {
    setPending(true)
    try {
      await adjustWallet({ clientId, amount: dollars, direction, reasonCode: reason, note })
      toast.success("Wallet updated")
      setDollars("")
      setNote("")
      onDone()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Wallet adjustment"
      description="Corrects the wallet balance up or down."
      footer={
        <Button disabled={pending} onClick={() => void submit()}>
          Save adjustment
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <LabelledField id="adjust-direction" label="Direction">
          <OptionSelect id="adjust-direction" items={DIRECTIONS} value={direction} onChange={setDirection} />
        </LabelledField>
        <LabelledField id="adjust-amount" label="Amount">
          <MoneyInput id="adjust-amount" value={dollars} onChange={setDollars} className="w-full" />
        </LabelledField>
      </div>
      <ReasonFields idPrefix="adjust" reason={reason} note={note} onReason={setReason} onNote={setNote} />
    </AdminSection>
  )
}

type RefundFormProps = {
  payments: { id: string; type: string; amountCents: number; createdAt: string }[]
  onDone: () => void
}

function RefundForm({ payments, onDone }: RefundFormProps) {
  const [paymentId, setPaymentId] = useState<string | null>(null)
  const [reason, setReason] = useState<ReasonCode>("service_issue")
  const [note, setNote] = useState("")
  const [pending, setPending] = useState(false)

  async function submit() {
    if (!paymentId) return
    setPending(true)
    try {
      await refundPayment({ paymentId, reasonCode: reason, note })
      toast.success("Payment refunded")
      setNote("")
      onDone()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Refund a payment"
      description="Pick a settled payment to refund in full."
      className="lg:col-span-2"
      footer={
        <Button variant="destructive" disabled={pending || !paymentId} onClick={() => void submit()}>
          Refund
        </Button>
      }
    >
      {payments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No settled payments to refund.</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {payments.map((payment) => {
            const chosen = payment.id === paymentId
            return (
              <li key={payment.id}>
                <button
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => setPaymentId(payment.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-muted",
                    chosen && "border-primary bg-primary/5"
                  )}
                >
                  <span className="flex flex-col">
                    <span className="font-medium">{formatPaymentType(payment.type)}</span>
                    <span className="text-xs text-muted-foreground">{formatDateTime(payment.createdAt)}</span>
                  </span>
                  <span className="font-medium tabular-nums">{formatMoney(payment.amountCents)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <ReasonFields idPrefix="refund" reason={reason} note={note} onReason={setReason} onNote={setNote} />
      </div>
    </AdminSection>
  )
}
