"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { MoneyInput } from "@/components/backoffice/money-input"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { updateVariant } from "@/lib/api/admin-services"
import { errorMessage } from "@/lib/api/errors"
import type { ServiceCategory, ServiceVariant } from "@/lib/types"

function dollars(cents: number) {
  return (cents / 100).toFixed(2)
}

/** Size band by dog count. Transport variants sit in the same cell when both exist. */
export function PriceMatrix({ category, onSaved }: { category: ServiceCategory; onSaved: () => void }) {
  const bands = category.weightBands.length > 0 ? category.weightBands : [{ id: "", label: "All sizes" }]
  return (
    <AdminSection title="Price matrix" description="Quick edit of every price by size and number of dogs." contentClassName="px-0">
      <Table className="min-w-[32rem]">
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Size</TableHead>
            <TableHead>1 dog</TableHead>
            <TableHead className="pr-4">2 dogs</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {bands.map((band) => (
            <TableRow key={band.id || "all"} className="align-top">
              <TableCell className="pl-4 font-medium">{band.label}</TableCell>
              <TableCell>
                <Cell categoryId={category.id} variants={matching(category.variants, band.id, 1)} onSaved={onSaved} />
              </TableCell>
              <TableCell className="pr-4">
                <Cell categoryId={category.id} variants={matching(category.variants, band.id, 2)} onSaved={onSaved} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </AdminSection>
  )
}

function matching(variants: ServiceVariant[], bandId: string, dogCount: 1 | 2) {
  return variants.filter((variant) => (variant.weightBandId ?? "") === bandId && variant.dogCount === dogCount)
}

function Cell({ categoryId, variants, onSaved }: { categoryId: string; variants: ServiceVariant[]; onSaved: () => void }) {
  if (variants.length === 0) return <span className="text-muted-foreground">—</span>
  return (
    <div className="flex flex-col gap-2">
      {variants.map((variant) => (
        <PriceField key={variant.id} categoryId={categoryId} variant={variant} onSaved={onSaved} />
      ))}
    </div>
  )
}

function PriceField({ categoryId, variant, onSaved }: { categoryId: string; variant: ServiceVariant; onSaved: () => void }) {
  const [price, setPrice] = useState(dollars(variant.priceCents))
  const [pending, setPending] = useState(false)
  async function save() {
    setPending(true)
    try {
      await updateVariant(categoryId, variant.id, {
        price,
        durationMinutes: variant.durationMinutes,
        acuityAppointmentTypeId: variant.acuityAppointmentTypeId,
        isFromPrice: variant.isFromPrice,
        dogCount: variant.dogCount,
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
    <div className="flex flex-wrap items-center gap-2">
      <MoneyInput id={`matrix-${variant.id}`} aria-label={`${variant.name} price`} value={price} onChange={setPrice} className="w-28" />
      <Button size="sm" variant="outline" disabled={pending} onClick={() => void save()}>
        Save
      </Button>
      <span className="text-xs text-muted-foreground">{variant.includesTransport ? "With transport" : variant.name}</span>
    </div>
  )
}
