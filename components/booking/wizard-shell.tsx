"use client"

import { useRouter } from "next/navigation"
import { useEffect, type ReactNode } from "react"

import { BookingBreadcrumb } from "@/components/booking/booking-breadcrumb"
import { BookingSummary } from "@/components/booking/booking-summary"
import { RequireSession } from "@/components/layout/require-session"
import { PageHeader } from "@/components/shared/page-header"
import { Spinner } from "@/components/ui/spinner"
import { useBookingDraft } from "@/hooks/use-booking-draft"
import { firstIncompleteStep, stepIndex, type StepKey } from "@/lib/booking/draft"
import { canActAsClient } from "@/lib/permissions"

type WizardShellProps = {
  step: StepKey
  title: string
  description?: string
  /** Payment renders its own summary with discounts and credit applied. */
  showSummary?: boolean
  children: ReactNode
}

export function WizardShell({ step, title, description, showSummary = true, children }: WizardShellProps) {
  const router = useRouter()
  const { draft, ready } = useBookingDraft()
  const current = stepIndex(step)
  const resumeAt = firstIncompleteStep(draft)
  const mustResume = ready && current > stepIndex(resumeAt.key)

  useEffect(() => {
    if (mustResume) router.replace(resumeAt.path)
  }, [mustResume, resumeAt.path, router])

  const body =
    !ready || mustResume ? (
      <div className="flex min-h-80 items-center justify-center">
        <Spinner className="size-6" />
      </div>
    ) : showSummary ? (
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">{children}</div>
        <BookingSummary draft={draft} />
      </div>
    ) : (
      children
    )

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      <BookingBreadcrumb current={current} />
      <PageHeader title={title} description={description} />
      {current === 0 ? body : <RequireSession allow={canActAsClient}>{body}</RequireSession>}
    </div>
  )
}
