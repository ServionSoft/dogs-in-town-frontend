"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { MoneyInput } from "@/components/backoffice/money-input"
import { OptionSelect } from "@/components/backoffice/option-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { updateVariant, updateWeightBand } from "@/lib/api/admin-services"
import { errorMessage } from "@/lib/api/errors"
import type { ServiceCategory, ServiceVariant, WeightBand } from "@/lib/types"

function dollars(cents: number) {
  return (cents / 100).toFixed(2)
}

const DOG_ITEMS = [
  { value: "1" as const, label: "1 dog" },
  { value: "2" as const, label: "2 dogs" },
]

type SectionProps = { category: ServiceCategory; onSaved: () => void }

export function WeightBandsSection({ category, onSaved }: SectionProps) {
  return (
    <AdminSection title="Weight bands" description="Dogs are matched to a band by weight." contentClassName="px-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Band</TableHead>
            <TableHead>From</TableHead>
            <TableHead>To</TableHead>
            <TableHead className="pr-4 text-right">
              <span className="sr-only">Save</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {category.weightBands.map((band) => (
            <BandRow key={band.id} categoryId={category.id} band={band} onSaved={onSaved} />
          ))}
        </TableBody>
      </Table>
    </AdminSection>
  )
}

function KgInput({ id, label, value, placeholder, onChange }: { id: string; label: string; value: string; placeholder?: string; onChange: (value: string) => void }) {
  return (
    <InputGroup className="w-28">
      <InputGroupInput id={id} aria-label={label} inputMode="decimal" value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      <InputGroupAddon align="inline-end">
        <InputGroupText>kg</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  )
}

function BandRow({ categoryId, band, onSaved }: { categoryId: string; band: WeightBand; onSaved: () => void }) {
  const [label, setLabel] = useState(band.label)
  const [minKg, setMinKg] = useState(String(band.minKg))
  const [maxKg, setMaxKg] = useState(band.maxKg === null ? "" : String(band.maxKg))
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await updateWeightBand(categoryId, band.id, { label, minKg: Number(minKg), maxKg: maxKg === "" ? null : Number(maxKg) })
      toast.success("Band saved")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <TableRow>
      <TableCell className="pl-4">
        <Input aria-label={`${band.label} name`} className="w-40" value={label} onChange={(event) => setLabel(event.target.value)} />
      </TableCell>
      <TableCell>
        <KgInput id={`${band.id}-min`} label={`${band.label} minimum`} value={minKg} onChange={setMinKg} />
      </TableCell>
      <TableCell>
        <KgInput id={`${band.id}-max`} label={`${band.label} maximum`} value={maxKg} placeholder="No max" onChange={setMaxKg} />
      </TableCell>
      <TableCell className="pr-4 text-right">
        <Button size="sm" variant="outline" disabled={pending} onClick={() => void save()}>
          Save
        </Button>
      </TableCell>
    </TableRow>
  )
}

export function PricesSection({ category, onSaved }: SectionProps) {
  return (
    <AdminSection title="Prices" description="Each row is a price option for this service, with its length and Acuity type." contentClassName="px-0">
      <Table className="min-w-[48rem]">
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Option</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>From price</TableHead>
            <TableHead>Length</TableHead>
            <TableHead>Dogs</TableHead>
            <TableHead>Acuity type</TableHead>
            <TableHead className="pr-4 text-right">
              <span className="sr-only">Save</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {category.variants.map((variant) => (
            <VariantRow key={variant.id} categoryId={category.id} variant={variant} onSaved={onSaved} />
          ))}
        </TableBody>
      </Table>
    </AdminSection>
  )
}

function VariantRow({ categoryId, variant, onSaved }: { categoryId: string; variant: ServiceVariant; onSaved: () => void }) {
  const [price, setPrice] = useState(dollars(variant.priceCents))
  const [minutes, setMinutes] = useState(String(variant.durationMinutes))
  const [acuity, setAcuity] = useState(variant.acuityAppointmentTypeId)
  const [fromPrice, setFromPrice] = useState(variant.isFromPrice)
  const [dogCount, setDogCount] = useState<1 | 2>(variant.dogCount)
  const [pending, setPending] = useState(false)
  const id = (field: string) => `${variant.id}-${field}`

  async function save() {
    setPending(true)
    try {
      await updateVariant(categoryId, variant.id, {
        price,
        durationMinutes: Number(minutes),
        acuityAppointmentTypeId: acuity,
        isFromPrice: fromPrice,
        dogCount,
      })
      toast.success("Price saved")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <TableRow>
      <TableCell className="pl-4 font-medium">{variant.name}</TableCell>
      <TableCell>
        <MoneyInput id={id("price")} aria-label={`${variant.name} price`} value={price} onChange={setPrice} className="w-28" />
      </TableCell>
      <TableCell>
        <Switch aria-label={`${variant.name} is a from price`} checked={fromPrice} onCheckedChange={setFromPrice} />
      </TableCell>
      <TableCell>
        <InputGroup className="w-28">
          <InputGroupInput aria-label={`${variant.name} minutes`} inputMode="numeric" value={minutes} onChange={(event) => setMinutes(event.target.value)} />
          <InputGroupAddon align="inline-end">
            <InputGroupText>min</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </TableCell>
      <TableCell>
        <OptionSelect
          id={id("dogs")}
          aria-label={`${variant.name} dogs`}
          items={DOG_ITEMS}
          value={String(dogCount) as "1" | "2"}
          onChange={(value) => setDogCount(value === "2" ? 2 : 1)}
          className="w-28"
        />
      </TableCell>
      <TableCell>
        <Input aria-label={`${variant.name} Acuity type`} className="w-36 font-mono text-xs" value={acuity} onChange={(event) => setAcuity(event.target.value)} />
      </TableCell>
      <TableCell className="pr-4 text-right">
        <Button size="sm" variant="outline" disabled={pending} onClick={() => void save()}>
          Save
        </Button>
      </TableCell>
    </TableRow>
  )
}
