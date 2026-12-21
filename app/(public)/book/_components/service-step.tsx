"use client"

import { useState } from "react"

import { ChoiceCard } from "@/components/booking/choice-card"
import { WizardActions } from "@/components/booking/wizard-actions"
import { WizardShell } from "@/components/booking/wizard-shell"
import { PaymentBadges } from "@/components/catalogue/payment-badge"
import { Money } from "@/components/shared/money"
import { QueryState } from "@/components/shared/query-state"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useApi } from "@/hooks/use-api"
import { useBookingDraft } from "@/hooks/use-booking-draft"
import { listCategories } from "@/lib/api/catalogue"
import { withService } from "@/lib/booking/draft"
import { fromPriceCents } from "@/lib/catalogue-display"
import type { Id, ServiceCategory } from "@/lib/types"

export function ServiceStep({ initialSlug }: { initialSlug: string | null }) {
  const { draft, update } = useBookingDraft()
  const categories = useApi("categories", () => listCategories())

  return (
    <WizardShell step="service" title="Book a visit" description="Choose a service. You'll pick the option next.">
      <QueryState data={categories.data} loading={categories.loading} error={categories.error} onRetry={categories.reload}>
        {(list) => (
          <ServicePicker
            categories={list}
            initialId={list.find((category) => category.slug === initialSlug)?.id ?? draft.categoryId}
            onConfirm={(categoryId) => update((current) => withService(current, categoryId))}
          />
        )}
      </QueryState>
    </WizardShell>
  )
}

type ServicePickerProps = {
  categories: ServiceCategory[]
  initialId: Id | null
  onConfirm: (categoryId: Id) => void
}

function ServicePicker({ categories, initialId, onConfirm }: ServicePickerProps) {
  const [categoryId, setCategoryId] = useState<Id | null>(initialId)

  return (
    <>
      <FieldSet>
        <FieldLegend>Services</FieldLegend>
        <RadioGroup value={categoryId} onValueChange={(value) => setCategoryId(value as Id)} className="sm:grid-cols-2">
          {categories.map((candidate) => (
            <ChoiceCard
              key={candidate.id}
              id={`category-${candidate.id}`}
              title={candidate.name}
              description={candidate.shortDescription}
              aside={
                <span className="flex flex-col">
                  <span className="text-xs text-muted-foreground">from</span>
                  <Money cents={fromPriceCents(candidate)} whole />
                </span>
              }
              control={<RadioGroupItem value={candidate.id} id={`category-${candidate.id}`} />}
            >
              {candidate.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin-supplied image URLs are not in the image allow-list
                <img src={candidate.imageUrl} alt="" className="mt-2 h-28 w-full rounded-md object-cover" />
              ) : null}
              <div className="pt-1.5">
                <PaymentBadges category={candidate} />
              </div>
            </ChoiceCard>
          ))}
        </RadioGroup>
      </FieldSet>

      <WizardActions
        step="service"
        canContinue={categoryId !== null}
        onContinue={() => {
          if (categoryId) onConfirm(categoryId)
        }}
      />
    </>
  )
}
