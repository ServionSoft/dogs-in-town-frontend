"use client"

import { InfoIcon } from "lucide-react"
import { useState } from "react"

import { ChoiceCard } from "@/components/booking/choice-card"
import { CountSelect } from "@/components/booking/count-select"
import { WizardActions } from "@/components/booking/wizard-actions"
import { WizardShell } from "@/components/booking/wizard-shell"
import { Money } from "@/components/shared/money"
import { QueryState } from "@/components/shared/query-state"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useApi } from "@/hooks/use-api"
import { useBookingDraft } from "@/hooks/use-booking-draft"
import { listCategories } from "@/lib/api/catalogue"
import { isBanded, isClass, MAX_CLASS_ATTENDEES, withAppointment, type BookingDraft } from "@/lib/booking/draft"
import { eligibilityNotes, formatDuration } from "@/lib/catalogue-display"
import { formatWeightBand } from "@/lib/format"
import type { Id, ServiceCategory, ServiceVariant } from "@/lib/types"

export function AppointmentStep() {
  const { draft, update } = useBookingDraft()
  const categories = useApi("categories", () => listCategories())
  const category = categories.data?.find((candidate) => candidate.id === draft.categoryId)

  return (
    <WizardShell
      step="appointment"
      title={category ? category.name : "Appointment"}
      description="Choose the appointment that suits you."
    >
      <QueryState data={categories.data} loading={categories.loading} error={categories.error} onRetry={categories.reload}>
        {() =>
          category ? (
            <AppointmentPicker
              category={category}
              draft={draft}
              onConfirm={(variantId, attendees) => update((current) => withAppointment(current, variantId, attendees))}
            />
          ) : null
        }
      </QueryState>
    </WizardShell>
  )
}

type AppointmentPickerProps = {
  category: ServiceCategory
  draft: BookingDraft
  onConfirm: (variantId: Id, attendees: number) => void
}

function AppointmentPicker({ category, draft, onConfirm }: AppointmentPickerProps) {
  const onlyVariant = category.variants.length === 1 ? category.variants[0].id : null
  const [variantId, setVariantId] = useState<Id | null>(draft.variantId ?? onlyVariant)
  const [attendees, setAttendees] = useState(Math.max(1, Math.min(draft.attendees, MAX_CLASS_ATTENDEES)))
  const classBooking = isClass(category)
  const banded = isBanded(category)

  return (
    <>
      <CategoryNotes category={category} />
      <FieldSet>
        <FieldLegend>{banded ? "Your dog's size" : "Appointment"}</FieldLegend>
        {banded ? (
          <p className="text-sm text-muted-foreground">
            Pick the size that matches your dog&apos;s weight. Each booking is for one dog.
          </p>
        ) : null}
        <RadioGroup value={variantId} onValueChange={(value) => setVariantId(value as Id)} className={banded ? "sm:grid-cols-2" : undefined}>
          {category.variants.map((variant) => (
            <ChoiceCard
              key={variant.id}
              id={`variant-${variant.id}`}
              title={variant.name}
              description={describeVariant(category, variant)}
              aside={
                <span className="flex flex-col">
                  {variant.isFromPrice ? <span className="text-xs text-muted-foreground">from</span> : null}
                  <Money cents={variant.priceCents} />
                </span>
              }
              control={<RadioGroupItem value={variant.id} id={`variant-${variant.id}`} />}
            >
              {banded || classBooking ? null : (
                <div className="flex flex-wrap gap-1.5 pt-1.5">
                  <Badge variant="outline">{variant.dogCount === 2 ? "2 dogs" : "1 dog"}</Badge>
                  {variant.includesTransport ? <Badge variant="outline">Includes transport</Badge> : null}
                </div>
              )}
            </ChoiceCard>
          ))}
        </RadioGroup>
      </FieldSet>

      {classBooking ? (
        <CountSelect
          id="attendees"
          label="Number of people"
          value={attendees}
          min={1}
          max={MAX_CLASS_ATTENDEES}
          unit={(value) => (value === 1 ? "person" : "people")}
          onChange={setAttendees}
        />
      ) : null}

      <WizardActions
        step="appointment"
        canContinue={variantId !== null}
        hint={classBooking ? `Up to ${MAX_CLASS_ATTENDEES} people per booking. The price is per person.` : undefined}
        onContinue={() => {
          if (variantId) onConfirm(variantId, classBooking ? attendees : 0)
        }}
      />
    </>
  )
}

function describeVariant(category: ServiceCategory, variant: ServiceVariant) {
  const duration = formatDuration(variant.durationMinutes)
  const band = category.weightBands.find((candidate) => candidate.id === variant.weightBandId)
  return band ? `${formatWeightBand(band.minKg, band.maxKg)} · ${duration}` : duration
}

function CategoryNotes({ category }: { category: ServiceCategory }) {
  const notes = eligibilityNotes(category)
  if (notes.length === 0) return null
  return (
    <Alert>
      <InfoIcon />
      <AlertTitle>Before you book {category.name}</AlertTitle>
      <AlertDescription>
        <ul className="list-disc pl-4">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  )
}
