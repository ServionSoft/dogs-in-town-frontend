"use client"

import { BusIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useState } from "react"

import { ChoiceCard } from "@/components/booking/choice-card"
import { WizardActions } from "@/components/booking/wizard-actions"
import { WizardShell } from "@/components/booking/wizard-shell"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useApi } from "@/hooks/use-api"
import { useBookingDraft } from "@/hooks/use-booking-draft"
import { getBookingSites, type BookingSites } from "@/lib/api/booking"
import { withSite } from "@/lib/booking/draft"
import type { Id } from "@/lib/types"

export function SiteStep() {
  return (
    <WizardShell step="site" title="Where would you like to book?" description="Only locations offering this service are shown.">
      <SiteContent />
    </WizardShell>
  )
}

function SiteContent() {
  const { draft, update } = useBookingDraft()
  const categoryId = draft.categoryId ?? ""
  const sites = useApi(`booking-sites:${categoryId}:${draft.variantId}`, () =>
    getBookingSites({ categoryId, variantId: draft.variantId })
  )

  return (
    <QueryState data={sites.data} loading={sites.loading} error={sites.error} onRetry={sites.reload}>
      {(result) => (
        <SitePicker
          result={result}
          initialSiteId={draft.siteId}
          onConfirm={(siteId) => update((current) => withSite(current, siteId))}
        />
      )}
    </QueryState>
  )
}

type SitePickerProps = {
  result: BookingSites
  initialSiteId: Id | null
  onConfirm: (siteId: Id) => void
}

function SitePicker({ result, initialSiteId, onConfirm }: SitePickerProps) {
  const { sites, homeSiteId, transportUnavailableFor } = result
  const ordered = [...sites].sort((a, b) => Number(b.id === homeSiteId) - Number(a.id === homeSiteId))
  const fallback = ordered.length === 1 ? ordered[0].id : homeSiteId
  const [siteId, setSiteId] = useState<Id | null>(() => {
    const preferred = initialSiteId ?? fallback
    return sites.some((site) => site.id === preferred) ? preferred : null
  })

  if (transportUnavailableFor) {
    return (
      <EmptyState
        icon={BusIcon}
        title="The Doggy Bus doesn't reach you yet"
        description={`None of our transport runs cover ${transportUnavailableFor}. Choose an option without transport.`}
        action={
          <Button variant="outline" render={<Link href="/book" />} nativeButton={false}>
            Change option
          </Button>
        }
      />
    )
  }

  return (
    <>
      <RadioGroup value={siteId} onValueChange={(value) => setSiteId(value as Id)}>
        {ordered.map((site) => (
          <ChoiceCard
            key={site.id}
            id={`site-${site.id}`}
            title={site.name}
            description={`${site.address}, ${site.suburb} ${site.postcode}`}
            aside={
              site.imageUrl ? (
                <Image src={site.imageUrl} alt="" width={96} height={96} className="size-16 rounded-md object-cover" />
              ) : null
            }
            control={<RadioGroupItem value={site.id} id={`site-${site.id}`} />}
          >
            <span className="pt-1 text-xs text-muted-foreground">{site.openingHours}</span>
            {site.id === homeSiteId ? (
              <span className="pt-1.5">
                <Badge variant="secondary">Your usual location</Badge>
              </span>
            ) : null}
          </ChoiceCard>
        ))}
      </RadioGroup>
      <WizardActions
        step="site"
        canContinue={siteId !== null}
        onContinue={() => {
          if (siteId) onConfirm(siteId)
        }}
      />
    </>
  )
}
