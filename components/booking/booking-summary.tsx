"use client"

import { CalendarDaysIcon, MapPinIcon } from "lucide-react"

import { PriceSummary } from "@/components/shared/price-summary"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useApi } from "@/hooks/use-api"
import { quoteDraft } from "@/lib/api/booking"
import { getCategoryById, listSites } from "@/lib/api/catalogue"
import { draftKey, type BookingDraft } from "@/lib/booking/draft"
import { addDays } from "@/lib/dates"
import { formatDate, formatTime } from "@/lib/format"

const MAX_LISTED_DATES = 4

export function BookingSummary({ draft }: { draft: BookingDraft }) {
  const categoryId = draft.categoryId
  const category = useApi(categoryId ? `category-id:${categoryId}` : null, () => getCategoryById(categoryId ?? ""))
  const sites = useApi("sites", listSites)
  const quoteKey = categoryId && draft.variantId ? `quote:${draftKey(draft)}` : null
  const quote = useApi(quoteKey, () => quoteDraft(draft))

  const site = sites.data?.find((candidate) => candidate.id === draft.siteId)
  const firstSlot = draft.slots[0]

  return (
    <Card className="lg:sticky lg:top-20">
      <CardHeader>
        <CardTitle>Your booking</CardTitle>
        <CardDescription>
          {category.data ? category.data.category.name : categoryId ? "Loading…" : "Choose a service to see prices."}
        </CardDescription>
      </CardHeader>
      {categoryId ? (
        <CardContent className="flex flex-col gap-4">
          {site || firstSlot ? (
            <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
              {site ? (
                <span className="flex items-center gap-1.5">
                  <MapPinIcon className="size-4" />
                  {site.name}
                </span>
              ) : null}
              {draft.slots.slice(0, MAX_LISTED_DATES).map((slot) => (
                <span key={slot.startAt} className="flex items-center gap-1.5">
                  <CalendarDaysIcon className="size-4" />
                  {formatDate(slot.date)}, {formatTime(slot.startAt)}
                  {draft.nights > 0 ? ` to ${formatDate(addDays(slot.date, draft.nights))}` : null}
                </span>
              ))}
              {draft.slots.length > MAX_LISTED_DATES ? (
                <span className="pl-5.5">and {draft.slots.length - MAX_LISTED_DATES} more dates</span>
              ) : null}
            </div>
          ) : null}
          {quote.data ? (
            <>
              <PriceSummary
                lines={quote.data.lines}
                fullPriceCents={quote.data.fullPriceCents}
                dueNowCents={quote.data.dueNowCents}
                dueInStoreCents={quote.data.dueInStoreCents}
              />
              {quote.data.isEstimate ? (
                <p className="text-xs text-muted-foreground">
                  Estimate for one visit. The final price updates as you make your choices.
                </p>
              ) : null}
            </>
          ) : quote.error ? (
            <p className="text-sm text-destructive">{quote.error.message}</p>
          ) : !draft.variantId ? (
            <p className="text-sm text-muted-foreground">Choose an appointment to see the price.</p>
          ) : (
            <Skeleton className="h-32 w-full" />
          )}
        </CardContent>
      ) : null}
    </Card>
  )
}
