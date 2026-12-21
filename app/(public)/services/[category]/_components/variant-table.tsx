"use client"

import { useState } from "react"

import { Money } from "@/components/shared/money"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { bandForWeight } from "@/lib/booking-math"
import { formatDuration } from "@/lib/catalogue-display"
import { formatWeightBand } from "@/lib/format"
import type { ServiceCategory } from "@/lib/types"

export function VariantTable({ category }: { category: ServiceCategory }) {
  const [weightInput, setWeightInput] = useState("")
  const hasBands = category.weightBands.length > 0
  const weightKg = Number.parseFloat(weightInput)
  const matchedBand =
    hasBands && Number.isFinite(weightKg) && weightKg > 0 ? bandForWeight(category.weightBands, weightKg) : null
  const perNight = category.depositBasis === "per_dog_per_night"

  return (
    <div className="flex flex-col gap-4">
      {hasBands ? (
        <Field className="max-w-xs">
          <FieldLabel htmlFor="weight-preview">Your dog&apos;s weight (kg)</FieldLabel>
          <Input
            id="weight-preview"
            type="number"
            inputMode="decimal"
            min={0}
            step={0.1}
            placeholder="e.g. 12.5"
            value={weightInput}
            onChange={(event) => setWeightInput(event.target.value)}
          />
          <FieldDescription>
            {matchedBand
              ? `${matchedBand.label} (${formatWeightBand(matchedBand.minKg, matchedBand.maxKg)}) is highlighted below.`
              : "Price depends on size. Enter a weight to see which band applies."}
          </FieldDescription>
        </Field>
      ) : null}

      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Option</TableHead>
              {hasBands ? <TableHead>Size</TableHead> : <TableHead>Dogs</TableHead>}
              <TableHead>Duration</TableHead>
              <TableHead className="text-right">Price{perNight ? " per night" : ""}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {category.variants.map((variant) => {
              const band = category.weightBands.find((candidate) => candidate.id === variant.weightBandId)
              return (
                <TableRow
                  key={variant.id}
                  data-state={matchedBand && band?.id === matchedBand.id ? "selected" : undefined}
                >
                  <TableCell className="font-medium whitespace-normal">{variant.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {band ? formatWeightBand(band.minKg, band.maxKg) : `${variant.dogCount} dog${variant.dogCount === 2 ? "s" : ""}`}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDuration(variant.durationMinutes)}</TableCell>
                  <TableCell className="text-right">
                    {variant.isFromPrice ? <span className="text-muted-foreground">from </span> : null}
                    <Money cents={variant.priceCents} whole className="font-medium" />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
