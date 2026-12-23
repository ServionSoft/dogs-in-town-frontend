"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { CheckField, LabelledField, SwitchField } from "@/components/backoffice/labelled-field"
import { MoneyInput } from "@/components/backoffice/money-input"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApi } from "@/hooks/use-api"
import { createAddOn, updateAddOn } from "@/lib/api/admin-services"
import { errorMessage } from "@/lib/api/errors"
import { listAddOns, listCategories } from "@/lib/api/catalogue"
import type { AddOn, AddOnPaymentTiming, ServiceCategory } from "@/lib/types"

function dollars(cents: number) {
  return (cents / 100).toFixed(2)
}

export function AddOnsPage() {
  const addOns = useApi("admin-addons", listAddOns)
  const categories = useApi("admin-addon-categories", () => listCategories({ includeHidden: true }))
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Add-ons" description="Price, from-price, when it is paid, and which services it can be added to." />
      <QueryState data={addOns.data} loading={addOns.loading} error={addOns.error} onRetry={addOns.reload}>
        {(rows) => (
          <QueryState data={categories.data} loading={categories.loading} error={categories.error} onRetry={categories.reload}>
            {(categoryRows) => (
              <div className="flex flex-col gap-4">
                <CreateAddOn categories={categoryRows} onCreated={addOns.reload} />
                {rows.map((addOn) => (
                  <AddOnEditor key={addOn.id} addOn={addOn} categories={categoryRows} />
                ))}
              </div>
            )}
          </QueryState>
        )}
      </QueryState>
    </div>
  )
}

function CreateAddOn({ categories, onCreated }: { categories: ServiceCategory[]; onCreated: () => void }) {
  const [name, setName] = useState("")
  const [groupName, setGroupName] = useState("extras")
  const [price, setPrice] = useState("")
  const [timing, setTiming] = useState<AddOnPaymentTiming>("at_booking")
  const [categoryIds, setCategoryIds] = useState<string[]>([])
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await createAddOn({ name, groupName, price, isFromPrice: false, paymentTiming: timing, categoryIds })
      toast.success("Add-on created")
      onCreated()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Add an add-on"
      footer={
        <Button disabled={pending} onClick={() => void save()}>
          Create add-on
        </Button>
      }
    >
      <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <LabelledField id="new-addon-name" label="Name">
          <Input id="new-addon-name" value={name} onChange={(event) => setName(event.target.value)} />
        </LabelledField>
        <LabelledField id="new-addon-group" label="Group">
          <Input id="new-addon-group" value={groupName} onChange={(event) => setGroupName(event.target.value)} />
        </LabelledField>
        <LabelledField id="new-addon-price" label="Price">
          <MoneyInput id="new-addon-price" value={price} onChange={setPrice} className="w-full" />
        </LabelledField>
        <LabelledField id="new-addon-timing" label="When it's paid">
          <Select items={TIMING_ITEMS} value={timing} onValueChange={(value) => setTiming(value === "in_store" ? "in_store" : "at_booking")}>
            <SelectTrigger id="new-addon-timing" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIMING_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </LabelledField>
      </div>
      <FieldSet>
        <FieldLegend variant="label">Available on</FieldLegend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <CheckField
              key={category.id}
              id={`new-addon-${category.id}`}
              label={category.name}
              checked={categoryIds.includes(category.id)}
              onCheckedChange={() =>
                setCategoryIds((current) => (current.includes(category.id) ? current.filter((id) => id !== category.id) : [...current, category.id]))
              }
            />
          ))}
        </div>
      </FieldSet>
    </AdminSection>
  )
}

function AddOnEditor({ addOn, categories }: { addOn: AddOn; categories: ServiceCategory[] }) {
  const [name, setName] = useState(addOn.name)
  const [price, setPrice] = useState(dollars(addOn.priceCents))
  const [fromPrice, setFromPrice] = useState(addOn.isFromPrice)
  const [timing, setTiming] = useState<AddOnPaymentTiming>(addOn.paymentTiming)
  const [categoryIds, setCategoryIds] = useState(categories.filter((category) => category.addOnIds.includes(addOn.id)).map((category) => category.id))
  const [pending, setPending] = useState(false)

  function toggle(id: string) {
    setCategoryIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  async function save() {
    setPending(true)
    try {
      await updateAddOn(addOn.id, { name, price, isFromPrice: fromPrice, paymentTiming: timing, categoryIds })
      toast.success("Add-on saved")
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  const id = (field: string) => `${addOn.id}-${field}`

  return (
    <AdminSection
      title={addOn.name}
      action={<Badge variant={timing === "at_booking" ? "secondary" : "outline"}>{timing === "at_booking" ? "Paid at booking" : "Paid in store"}</Badge>}
      footer={
        <Button disabled={pending} onClick={() => void save()}>
          Save add-on
        </Button>
      }
    >
      <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_9rem_12rem_auto]">
        <LabelledField id={id("name")} label="Name">
          <Input id={id("name")} value={name} onChange={(event) => setName(event.target.value)} />
        </LabelledField>
        <LabelledField id={id("price")} label="Price">
          <MoneyInput id={id("price")} value={price} onChange={setPrice} className="w-full" />
        </LabelledField>
        <LabelledField id={id("timing")} label="When it's paid">
          <Select items={TIMING_ITEMS} value={timing} onValueChange={(value) => setTiming(value === "in_store" ? "in_store" : "at_booking")}>
            <SelectTrigger id={id("timing")} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIMING_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </LabelledField>
        <SwitchField id={id("from")} label="From price" checked={fromPrice} onCheckedChange={setFromPrice} className="pb-2" />
      </div>
      <FieldSet>
        <FieldLegend variant="label">Available on</FieldLegend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <CheckField
              key={category.id}
              id={id(`category-${category.id}`)}
              label={category.name}
              checked={categoryIds.includes(category.id)}
              onCheckedChange={() => toggle(category.id)}
            />
          ))}
        </div>
      </FieldSet>
    </AdminSection>
  )
}

const TIMING_ITEMS = [
  { value: "at_booking", label: "Pay at booking" },
  { value: "in_store", label: "In store" },
]
