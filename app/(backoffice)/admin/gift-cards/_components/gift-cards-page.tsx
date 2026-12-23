"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { MoneyInput } from "@/components/backoffice/money-input"
import { DataTable, type Column } from "@/components/shared/data-table"
import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useApi } from "@/hooks/use-api"
import { createGiftCardProduct, listIssuedGiftCards, updateGiftCardProduct } from "@/lib/api/admin-products"
import { errorMessage } from "@/lib/api/errors"
import { listGiftCardProducts } from "@/lib/api/catalogue"
import { formatDate } from "@/lib/format"
import type { GiftCardProduct } from "@/lib/types"

type IssuedCard = Awaited<ReturnType<typeof listIssuedGiftCards>>[number]

const ISSUED_COLUMNS: Column<IssuedCard>[] = [
  { key: "code", header: "Code", cell: (card) => <span className="font-mono text-xs">{card.code}</span> },
  { key: "recipient", header: "Recipient", cell: (card) => card.recipientName },
  { key: "amount", header: "Value", cell: (card) => <Money cents={card.amountCents} />, className: "text-right" },
  { key: "balance", header: "Balance", cell: (card) => <Money cents={card.balanceCents} />, className: "text-right" },
  {
    key: "state",
    header: "State",
    cell: (card) =>
      card.balanceCents === 0 ? (
        <Badge variant="outline">Used</Badge>
      ) : card.balanceCents < card.amountCents ? (
        <Badge variant="info">Part used</Badge>
      ) : (
        <Badge variant="success">Unused</Badge>
      ),
  },
  { key: "issued", header: "Issued", cell: (card) => formatDate(card.createdAt) },
]

function dollars(cents: number) {
  return (cents / 100).toFixed(2)
}

export function GiftCardsPage() {
  const products = useApi("admin-gifts", listGiftCardProducts)
  const issued = useApi("admin-gift-issued", listIssuedGiftCards)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Gift cards" description="Denominations sold online, and the cards already issued." />
      <AdminSection title="Denominations" description="Amounts clients can buy on the gift cards page.">
        <CreateDenomination onCreated={products.reload} />
        <QueryState data={products.data} loading={products.loading} error={products.error} onRetry={products.reload}>
          {(rows) => (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((product, index) => (
                <Denomination key={product.id} product={product} position={index + 1} />
              ))}
            </div>
          )}
        </QueryState>
      </AdminSection>
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-lg font-semibold">Issued cards</h2>
        <QueryState data={issued.data} loading={issued.loading} error={issued.error} onRetry={issued.reload}>
          {(rows) => <DataTable columns={ISSUED_COLUMNS} rows={rows} rowKey={(card) => card.id} empty="No gift cards issued yet." />}
        </QueryState>
      </section>
    </div>
  )
}

function CreateDenomination({ onCreated }: { onCreated: () => void }) {
  const [amount, setAmount] = useState("")
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await createGiftCardProduct({ amount })
      toast.success("Denomination created")
      setAmount("")
      onCreated()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mb-4 flex items-center gap-2 rounded-lg border p-3">
      <label htmlFor="new-gift-amount" className="w-20 shrink-0 text-sm text-muted-foreground">
        New
      </label>
      <MoneyInput id="new-gift-amount" value={amount} onChange={setAmount} className="w-full" />
      <Button size="sm" disabled={pending} onClick={() => void save()}>
        Add
      </Button>
    </div>
  )
}

function Denomination({ product, position }: { product: GiftCardProduct; position: number }) {
  const [amount, setAmount] = useState(dollars(product.amountCents))
  const [pending, setPending] = useState(false)
  const id = `denomination-${product.id}`

  async function save() {
    setPending(true)
    try {
      await updateGiftCardProduct(product.id, { amount })
      toast.success("Denomination saved")
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex items-center gap-2 rounded-lg border p-3">
      <label htmlFor={id} className="w-20 shrink-0 text-sm text-muted-foreground">
        Option {position}
      </label>
      <MoneyInput id={id} value={amount} onChange={setAmount} className="w-full" />
      <Button size="sm" variant="outline" disabled={pending} onClick={() => void save()}>
        Save
      </Button>
    </div>
  )
}
