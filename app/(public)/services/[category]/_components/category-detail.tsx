"use client"

import { ArrowRightIcon, InfoIcon, SearchXIcon } from "lucide-react"
import Link from "next/link"

import { AddOnList } from "@/app/(public)/services/[category]/_components/add-on-list"
import { VariantTable } from "@/app/(public)/services/[category]/_components/variant-table"
import { PaymentBadges } from "@/components/catalogue/payment-badge"
import { RulesCard } from "@/components/catalogue/rules-card"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { SiteBadge } from "@/components/shared/site-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useApi } from "@/hooks/use-api"
import { getCategoryBySlug } from "@/lib/api/catalogue"
import { eligibilityNotes } from "@/lib/catalogue-display"

export function CategoryDetail({ slug }: { slug: string }) {
  const detail = useApi(`category:${slug}`, () => getCategoryBySlug(slug))

  if (detail.error?.code === "NOT_FOUND") {
    return (
      <EmptyState
        icon={SearchXIcon}
        title="Service not found"
        description="This service doesn't exist or is no longer offered."
        action={
          <Button variant="outline" nativeButton={false} render={<Link href="/" />}>
            See all services
          </Button>
        }
      />
    )
  }

  return (
    <QueryState {...detail} onRetry={detail.reload}>
      {({ category, addOns, sites }) => {
        const notes = eligibilityNotes(category)
        return (
          <>
            <PageHeader
              title={category.name}
              description={category.shortDescription}
              actions={
                <Button
                  size="lg"
                  nativeButton={false}
                  render={<Link href={`/book?category=${category.slug}`} />}
                >
                  Book this service
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              }
            />
            <PaymentBadges category={category} />

            {category.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- admin-supplied image URLs are not in the image allow-list
              <img src={category.imageUrl} alt="" className="h-56 w-full rounded-xl object-cover sm:h-72" />
            ) : null}

            {notes.length > 0 ? (
              <Alert>
                <InfoIcon />
                <AlertTitle>Before you book</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-4">
                    {notes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
              <div className="flex flex-col gap-6">
                {category.details.length > 0 ? (
                  <section className="flex flex-col gap-3">
                    <h2 className="font-heading text-lg font-semibold">What&apos;s included</h2>
                    <ul className="flex list-disc flex-col gap-1.5 pl-4 text-muted-foreground">
                      {category.details.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </section>
                ) : null}
                <section className="flex flex-col gap-3">
                  <h2 className="font-heading text-lg font-semibold">Prices</h2>
                  <VariantTable category={category} />
                  <p className="text-sm text-muted-foreground">All prices include GST.</p>
                </section>
                {addOns.length > 0 ? (
                  <section className="flex flex-col gap-3">
                    <h2 className="font-heading text-lg font-semibold">Add-ons</h2>
                    <AddOnList addOns={addOns} />
                  </section>
                ) : null}
              </div>

              <div className="flex flex-col gap-6">
                <RulesCard rules={category.rules} />
                <Card>
                  <CardHeader>
                    <CardTitle>Available at</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-2">
                    {sites.map((site) => (
                      <SiteBadge key={site.id} name={site.name} />
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        )
      }}
    </QueryState>
  )
}
