"use client"

import { SparklesIcon } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { CategoryCard } from "@/components/catalogue/category-card"
import { QueryState } from "@/components/shared/query-state"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useApi } from "@/hooks/use-api"
import { listCategories, listSites } from "@/lib/api/catalogue"
import { SERVICE_LINE_LABELS } from "@/lib/catalogue-display"

const ALL_SITES = "all"

export function ServiceCatalogue() {
  const [siteId, setSiteId] = useState(ALL_SITES)
  const sites = useApi("sites", listSites)
  const categories = useApi(`categories:${siteId}`, () =>
    listCategories(siteId === ALL_SITES ? undefined : { siteId })
  )

  const siteItems = [
    { value: ALL_SITES, label: "All locations" },
    ...(sites.data ?? []).map((site) => ({ value: site.id, label: site.name })),
  ]

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-semibold">Services</h2>
        <Select items={siteItems} value={siteId} onValueChange={(value) => setSiteId(value ?? ALL_SITES)}>
          <SelectTrigger className="w-48" aria-label="Filter by location">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {siteItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Alert>
        <SparklesIcon />
        <AlertTitle>New to Dogs in Town?</AlertTitle>
        <AlertDescription>
          Start with the First Day Intro Welcome Assessment. It&apos;s required before Playcare, Adventures
          and Boarding.
        </AlertDescription>
        <AlertAction>
          <Button size="sm" nativeButton={false} render={<Link href="/services/intro-assessment" />}>
            Book an intro
          </Button>
        </AlertAction>
      </Alert>

      <QueryState {...categories} onRetry={categories.reload} skeleton={<CatalogueSkeleton />}>
        {(items) => (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
                lineLabel={SERVICE_LINE_LABELS[category.serviceLine]}
              />
            ))}
          </div>
        )}
      </QueryState>
    </section>
  )
}

function CatalogueSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-56 w-full rounded-xl" />
      ))}
    </div>
  )
}
