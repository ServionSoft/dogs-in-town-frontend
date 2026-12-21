"use client"

import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { useNextStep } from "@/components/booking/use-next-step"
import { Button } from "@/components/ui/button"
import { BOOKING_STEPS, stepIndex, type StepKey } from "@/lib/booking/draft"

type WizardActionsProps = {
  step: StepKey
  canContinue: boolean
  hint?: ReactNode
} & (
  | {
      /** Persists the step's choices; navigation to the next step follows. */
      onContinue: () => void
      formId?: never
    }
  | {
      /** Continue submits this form, which validates and then calls `useNextStep`. */
      formId: string
      onContinue?: never
    }
)

export function WizardActions({ step, canContinue, hint, onContinue, formId }: WizardActionsProps) {
  const goNext = useNextStep(step)
  const previous = BOOKING_STEPS[stepIndex(step) - 1]

  function handleContinue() {
    onContinue?.()
    goNext()
  }

  return (
    <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
      {previous ? (
        <Button variant="ghost" render={<Link href={previous.path} />} nativeButton={false}>
          <ArrowLeftIcon data-icon="inline-start" />
          Back
        </Button>
      ) : (
        <span />
      )}
      <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
        {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
        {formId ? (
          <Button type="submit" form={formId} disabled={!canContinue}>
            Continue
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        ) : (
          <Button onClick={handleContinue} disabled={!canContinue}>
            Continue
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        )}
      </div>
    </div>
  )
}
