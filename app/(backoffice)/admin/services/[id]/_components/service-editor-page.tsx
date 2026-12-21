"use client"

import { ArrowLeftIcon, PlusIcon, Trash2Icon } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField, SwitchField } from "@/components/backoffice/labelled-field"
import { MoneyInput } from "@/components/backoffice/money-input"
import { OptionSelect } from "@/components/backoffice/option-select"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useApi } from "@/hooks/use-api"
import { updateCategoryCommercial } from "@/lib/api/admin-services"
import { errorMessage } from "@/lib/api/errors"
import { getCategoryById } from "@/lib/api/catalogue"
import type { ServiceCategory } from "@/lib/types"

import { PriceMatrix } from "./price-matrix"
import { PricesSection, WeightBandsSection } from "./service-rows"

function dollars(cents: number) {
  return (cents / 100).toFixed(2)
}

const FLOW_ITEMS: { value: ServiceCategory["flow"]; label: string }[] = [
  { value: "instant", label: "Instant booking" },
  { value: "request", label: "Request, staff confirm" },
]

const PAYMENT_ITEMS: { value: ServiceCategory["paymentMode"]; label: string }[] = [
  { value: "full", label: "Pay in full" },
  { value: "deposit", label: "Deposit" },
]

const BASIS_ITEMS = [
  { value: "per_dog" as const, label: "Per dog" },
  { value: "per_dog_per_night" as const, label: "Per dog per night" },
]

export function ServiceEditorPage({ categoryId }: { categoryId: string }) {
  const detail = useApi(`admin-service:${categoryId}`, () => getCategoryById(categoryId))
  return (
    <QueryState data={detail.data} loading={detail.loading} error={detail.error} onRetry={detail.reload}>
      {({ category }) => <Editor category={category} onSaved={detail.reload} />}
    </QueryState>
  )
}

function Editor({ category, onSaved }: { category: ServiceCategory; onSaved: () => void }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={category.name}
        description="Weight bands belong to this service. Each row is a price, not a separate service."
        actions={
          <>
            {category.visible ? <Badge variant="success">Visible</Badge> : <Badge variant="outline">Hidden</Badge>}
            <Button variant="outline" nativeButton={false} render={<Link href="/admin/services" />}>
              <ArrowLeftIcon data-icon="inline-start" />
              All services
            </Button>
          </>
        }
      />
      <Commercial category={category} onSaved={onSaved} />
      <PriceMatrix category={category} onSaved={onSaved} />
      {category.weightBands.length > 0 ? <WeightBandsSection category={category} onSaved={onSaved} /> : null}
      <PricesSection category={category} onSaved={onSaved} />
    </div>
  )
}

function Commercial({ category, onSaved }: { category: ServiceCategory; onSaved: () => void }) {
  const [flow, setFlow] = useState(category.flow)
  const [paymentMode, setPaymentMode] = useState(category.paymentMode)
  const [deposit, setDeposit] = useState(category.depositCents ? dollars(category.depositCents) : "")
  const [depositBasis, setDepositBasis] = useState(category.depositBasis)
  const [calendarName, setCalendarName] = useState(category.calendarName)
  const [minNoticeDays, setMinNoticeDays] = useState(String(category.minNoticeDays))
  const [minWeight, setMinWeight] = useState(category.minWeightKg === null ? "" : String(category.minWeightKg))
  const [newClientsOnly, setNewClientsOnly] = useState(category.newClientsOnly)
  const [requiresIntro, setRequiresIntro] = useState(category.requiresIntro)
  const [rules, setRules] = useState(category.rules.length > 0 ? category.rules : [""])
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await updateCategoryCommercial(category.id, {
        flow,
        paymentMode,
        deposit,
        depositBasis,
        calendarName,
        rulesText: rules.map((line) => line.trim()).filter(Boolean).join("\n"),
        minNoticeDays: Number(minNoticeDays),
        minWeightKg: minWeight === "" ? null : Number(minWeight),
        newClientsOnly,
        requiresIntro,
      })
      toast.success("Pricing saved")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Booking and deposit"
      description="How clients book this service and what they pay up front."
      footer={
        <Button disabled={pending} onClick={() => void save()}>
          Save booking settings
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <LabelledField id="svc-flow" label="Booking flow">
          <OptionSelect id="svc-flow" items={FLOW_ITEMS} value={flow} onChange={setFlow} />
        </LabelledField>
        <LabelledField id="svc-payment" label="Payment">
          <OptionSelect id="svc-payment" items={PAYMENT_ITEMS} value={paymentMode} onChange={setPaymentMode} />
        </LabelledField>
        <LabelledField id="svc-deposit" label="Deposit">
          <MoneyInput id="svc-deposit" value={deposit} onChange={setDeposit} className="w-full" />
        </LabelledField>
        <LabelledField id="svc-basis" label="Deposit basis">
          <OptionSelect id="svc-basis" items={BASIS_ITEMS} value={depositBasis ?? "per_dog"} onChange={setDepositBasis} />
        </LabelledField>
        <LabelledField id="svc-calendar" label="Acuity calendar" className="sm:col-span-2">
          <Input id="svc-calendar" value={calendarName} onChange={(event) => setCalendarName(event.target.value)} />
        </LabelledField>
        <LabelledField id="svc-notice" label="Minimum notice (days)">
          <Input id="svc-notice" inputMode="numeric" value={minNoticeDays} onChange={(event) => setMinNoticeDays(event.target.value)} />
        </LabelledField>
        <LabelledField id="svc-weight" label="Minimum weight (kg)">
          <Input id="svc-weight" inputMode="decimal" value={minWeight} placeholder="No minimum" onChange={(event) => setMinWeight(event.target.value)} />
        </LabelledField>
      </div>
      <div className="flex flex-wrap gap-6">
        <SwitchField id="svc-new-clients" label="New clients only" checked={newClientsOnly} onCheckedChange={setNewClientsOnly} />
        <SwitchField id="svc-intro" label="Requires the Intro Assessment" checked={requiresIntro} onCheckedChange={setRequiresIntro} />
      </div>
      <FieldSet>
        <FieldLegend variant="label">Rules shown to clients</FieldLegend>
        <div className="flex flex-col gap-2">
          {rules.map((line, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                aria-label={`Rule ${index + 1}`}
                value={line}
                onChange={(event) => setRules(rules.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))}
              />
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={`Remove rule ${index + 1}`}
                onClick={() => setRules(rules.filter((_, itemIndex) => itemIndex !== index))}
              >
                <Trash2Icon />
              </Button>
            </div>
          ))}
          <Button type="button" size="sm" variant="outline" className="w-fit" onClick={() => setRules([...rules, ""])}>
            <PlusIcon data-icon="inline-start" />
            Add rule
          </Button>
        </div>
      </FieldSet>
    </AdminSection>
  )
}
