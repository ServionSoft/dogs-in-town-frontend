"use client"

import { DogIcon, PlusIcon } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

import { ChoiceCard } from "@/components/booking/choice-card"
import { EligibilityReasons } from "@/components/booking/eligibility-reasons"
import { AddDogDialog } from "@/components/dogs/add-dog-dialog"
import { DogAvatar } from "@/components/shared/dog-avatar"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { INTRO_BOOKING_PATH } from "@/lib/booking/draft"
import { dogEligibility, setEligibilityRules } from "@/lib/booking/eligibility"
import { apiGet } from "@/lib/api/http"
import type { CatalogueRules } from "@/lib/types"
import { sizeMismatch } from "@/lib/booking/quote"
import { todaySydney } from "@/lib/format"
import type { Dog, Id, ServiceCategory, ServiceVariant } from "@/lib/types"

type DogPickerProps = {
  category: ServiceCategory
  variant: ServiceVariant
  dogs: Dog[]
  selected: Id[]
  onChange: (dogIds: Id[]) => void
}

export function DogPicker({ category, variant, dogs: loadedDogs, selected, onChange }: DogPickerProps) {
  const today = todaySydney()
  useEffect(() => {
    void apiGet<CatalogueRules>("/api/v1/catalogue-rules").then(setEligibilityRules).catch(() => undefined)
  }, [])
  const [addedDogs, setAddedDogs] = useState<Dog[]>([])
  const dogs = [...loadedDogs, ...addedDogs]
  const required = variant.dogCount
  const full = selected.length >= required

  function blockReason(dog: Dog) {
    const fits = sizeMismatch(category, variant, dog)
    if (fits) return `${dog.weightKg} kg suits the ${fits.label} option, not ${variant.name}.`
    return dogEligibility(category, dog, today).status === "blocked" ? "blocked" : null
  }

  function toggle(dogId: Id, checked: boolean) {
    if (!checked) return onChange(selected.filter((id) => id !== dogId))
    if (required === 1) return onChange([dogId])
    if (!full) onChange([...selected, dogId])
  }

  function handleAdded(dog: Dog) {
    setAddedDogs((current) => [...current, dog])
    if (!blockReason(dog)) toggle(dog.id, true)
  }

  const addDogButton = (
    <AddDogDialog
      onAdded={handleAdded}
      trigger={
        <Button variant="outline">
          <PlusIcon data-icon="inline-start" />
          Add a dog
        </Button>
      }
    />
  )

  if (dogs.length === 0) {
    return (
      <EmptyState icon={DogIcon} title="No dogs on your account yet" description="Add your dog to start booking." action={addDogButton} />
    )
  }

  const blockedByIntro =
    category.requiresIntro &&
    dogs.some((dog) => dog.introStatus === "not_booked" && dogEligibility(category, dog, today).status === "blocked")
  const anyWrongSize = dogs.some((dog) => sizeMismatch(category, variant, dog))

  return (
    <FieldSet>
      <FieldLegend>{required === 2 ? "Your dogs (choose two)" : "Your dog"}</FieldLegend>
      <FieldGroup className="gap-3">
        {dogs.map((dog) => {
          const eligibility = dogEligibility(category, dog, today)
          const reason = blockReason(dog)
          const checked = selected.includes(dog.id)
          const wrongSize = reason !== null && reason !== "blocked"
          return (
            <ChoiceCard
              key={dog.id}
              id={`dog-${dog.id}`}
              disabled={reason !== null}
              title={
                <span className="flex items-center gap-2">
                  <DogAvatar dog={dog} size="sm" />
                  {dog.name}
                </span>
              }
              description={`${dog.breed} · ${dog.weightKg} kg`}
              control={
                <Checkbox
                  id={`dog-${dog.id}`}
                  checked={checked}
                  disabled={reason !== null || (!checked && full && required > 1)}
                  onCheckedChange={(next) => toggle(dog.id, next)}
                />
              }
            >
              {wrongSize ? <p className="pt-1 text-sm text-destructive">{reason}</p> : <EligibilityReasons eligibility={eligibility} />}
            </ChoiceCard>
          )
        })}
      </FieldGroup>
      <div className="flex flex-wrap items-center gap-3">
        {addDogButton}
        {anyWrongSize ? (
          <Button variant="link" render={<Link href="/book/appointment" />} nativeButton={false}>
            Change size
          </Button>
        ) : null}
        {blockedByIntro ? (
          <Button variant="link" render={<Link href={INTRO_BOOKING_PATH} />} nativeButton={false}>
            Book an Intro Assessment
          </Button>
        ) : null}
      </div>
    </FieldSet>
  )
}
