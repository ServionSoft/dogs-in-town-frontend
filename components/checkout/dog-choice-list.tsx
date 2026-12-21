"use client"

import { InfoIcon } from "lucide-react"
import Link from "next/link"

import { ChoiceCard } from "@/components/booking/choice-card"
import { EligibilityReasons } from "@/components/booking/eligibility-reasons"
import { DogAvatar } from "@/components/shared/dog-avatar"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { FieldGroup } from "@/components/ui/field"
import type { DogOption } from "@/lib/api/purchase-checkout"
import { INTRO_BOOKING_PATH } from "@/lib/booking/draft"
import type { Id } from "@/lib/types"

type DogChoiceListProps = {
  options: DogOption[]
  selected: Id[]
  /** With a max of 1, picking a dog replaces the previous choice. */
  max: number
  onChange: (dogIds: Id[]) => void
}

export function DogChoiceList({ options, selected, max, onChange }: DogChoiceListProps) {
  const selectable = options.filter((option) => option.eligibility.status !== "blocked")
  const full = selected.length >= max

  function toggle(dogId: Id, checked: boolean) {
    if (!checked) onChange(selected.filter((id) => id !== dogId))
    else if (max === 1) onChange([dogId])
    else if (!full) onChange([...selected, dogId])
  }

  return (
    <div className="flex flex-col gap-3">
      {selectable.length < max ? (
        <Alert>
          <InfoIcon />
          <AlertTitle>Complete the Intro Assessment first</AlertTitle>
          <AlertDescription>
            <p>
              You need {max === 1 ? "a dog" : `${max} dogs`} who can join this service. Dogs who haven&apos;t done the
              Intro Assessment can book one now.
            </p>
            <Button variant="link" className="h-auto p-0" render={<Link href={INTRO_BOOKING_PATH} />} nativeButton={false}>
              Book an Intro Assessment
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}
      <FieldGroup className="gap-3">
        {options.map(({ dog, eligibility }) => {
          const blocked = eligibility.status === "blocked"
          const checked = selected.includes(dog.id)
          return (
            <ChoiceCard
              key={dog.id}
              id={`dog-${dog.id}`}
              disabled={blocked}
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
                  disabled={blocked || (!checked && full && max > 1)}
                  onCheckedChange={(next) => toggle(dog.id, next)}
                />
              }
            >
              <EligibilityReasons eligibility={eligibility} />
            </ChoiceCard>
          )
        })}
      </FieldGroup>
    </div>
  )
}
