"use client"

import { useState } from "react"

import { WizardActions } from "@/components/booking/wizard-actions"
import { WizardShell } from "@/components/booking/wizard-shell"
import { QueryState } from "@/components/shared/query-state"
import { useApi } from "@/hooks/use-api"
import { useBookingDraft } from "@/hooks/use-booking-draft"
import { getCategoryById } from "@/lib/api/catalogue"
import { getDetailsForm } from "@/lib/api/checkout"
import { listMyDogs } from "@/lib/api/dogs"
import { draftKey, isClass, withDetails, type BookingDraft } from "@/lib/booking/draft"
import type { Dog, Id, ServiceCategory, ServiceVariant } from "@/lib/types"

import { DetailsForm } from "./details-form"
import { DogPicker } from "./dog-picker"

export function DetailsStep() {
  const { draft } = useBookingDraft()
  const categoryId = draft.categoryId ?? ""
  const category = useApi(`category-id:${categoryId}`, () => getCategoryById(categoryId))

  return (
    <WizardShell step="details" title="Details" description="Tell us who's coming, answer a few questions and accept the terms.">
      <QueryState data={category.data} loading={category.loading} error={category.error} onRetry={category.reload}>
        {({ category: service }) => {
          const variant = service.variants.find((candidate) => candidate.id === draft.variantId)
          if (!variant) return null
          return isClass(service) ? (
            <DetailsSection category={service} draft={{ ...draft, dogIds: [] }} />
          ) : (
            <DogsAndDetails category={service} variant={variant} />
          )
        }}
      </QueryState>
    </WizardShell>
  )
}

function DogsAndDetails({ category, variant }: { category: ServiceCategory; variant: ServiceVariant }) {
  const { draft } = useBookingDraft()
  const dogs = useApi("my-dogs", listMyDogs)

  return (
    <QueryState data={dogs.data} loading={dogs.loading} error={dogs.error} onRetry={dogs.reload}>
      {(myDogs) => <DogSelection category={category} variant={variant} dogs={myDogs} draft={draft} />}
    </QueryState>
  )
}

type DogSelectionProps = { category: ServiceCategory; variant: ServiceVariant; dogs: Dog[]; draft: BookingDraft }

function DogSelection({ category, variant, dogs, draft }: DogSelectionProps) {
  const [dogIds, setDogIds] = useState<Id[]>(() => draft.dogIds.filter((id) => dogs.some((dog) => dog.id === id)))
  const complete = dogIds.length === variant.dogCount

  return (
    <>
      <DogPicker category={category} variant={variant} dogs={dogs} selected={dogIds} onChange={setDogIds} />
      {complete ? (
        <DetailsSection key={dogIds.join()} category={category} draft={{ ...draft, dogIds }} />
      ) : (
        <WizardActions
          step="details"
          canContinue={false}
          onContinue={() => undefined}
          hint={variant.dogCount === 2 ? "Choose two dogs to continue." : "Choose your dog to continue."}
        />
      )}
    </>
  )
}

/** Loads intake questions for the chosen dogs; the server re-checks size and eligibility. */
function DetailsSection({ category, draft }: { category: ServiceCategory; draft: BookingDraft }) {
  const { update } = useBookingDraft()
  const sections = useApi(`details:${draftKey(draft)}`, () => getDetailsForm(draft))

  return (
    <QueryState data={sections.data} loading={sections.loading} error={sections.error} onRetry={sections.reload}>
      {(list) => (
        <DetailsForm
          category={category}
          sections={list}
          savedConsents={draft.consents}
          onConfirm={(answers, consents) =>
            update((current) =>
              withDetails(current, {
                dogIds: draft.dogIds,
                formAnswers: { ...current.formAnswers, ...answers },
                consents,
              })
            )
          }
        />
      )}
    </QueryState>
  )
}
