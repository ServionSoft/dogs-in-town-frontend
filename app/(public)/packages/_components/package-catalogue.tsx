"use client"

import { InfoIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { RulesCard } from "@/components/catalogue/rules-card"
import { Money } from "@/components/shared/money"
import { QueryState } from "@/components/shared/query-state"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useApi } from "@/hooks/use-api"
import { getPackageCatalogue } from "@/lib/api/catalogue"
import type { PackageProduct } from "@/lib/types"

type PackageFamily = { name: string; sample: PackageProduct; options: PackageProduct[] }

function groupFamilies(products: PackageProduct[]) {
  const families = new Map<string, PackageFamily>()
  products.forEach((product) => {
    const family = families.get(product.familyName)
    if (family) family.options.push(product)
    else families.set(product.familyName, { name: product.familyName, sample: product, options: [product] })
  })
  return [...families.values()].map((family) => ({
    ...family,
    options: [...family.options].sort((a, b) => a.visits - b.visits),
  }))
}

export function PackageCatalogue() {
  const catalogue = useApi("package-catalogue", getPackageCatalogue)

  return (
    <QueryState {...catalogue} onRetry={catalogue.reload}>
      {({ categories, products, rules }) => {
        const families = groupFamilies(products)
        const known = new Set(categories.map((category) => category.id))
        const sections = [
          ...categories.map((category) => ({
            id: category.id,
            title: category.title,
            description: category.description,
            imageUrl: category.imageUrl,
            items: families.filter((family) => family.sample.packageCategoryId === category.id),
          })),
          {
            id: "more",
            title: "More packages",
            description: "",
            imageUrl: null,
            items: families.filter(
              (family) => !family.sample.packageCategoryId || !known.has(family.sample.packageCategoryId)
            ),
          },
        ].filter((section) => section.items.length > 0)
        return (
          <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
            <div className="flex flex-col gap-8">
              <Alert>
                <InfoIcon />
                <AlertDescription>
                  Packages are for returning clients whose dog has completed the Intro Assessment.
                </AlertDescription>
              </Alert>
              {sections.map((section) => (
                <section key={section.id} className="flex flex-col gap-3">
                  {section.imageUrl ? <SectionImage src={section.imageUrl} /> : null}
                  <div className="flex flex-col gap-1">
                    <h2 className="font-heading text-lg font-semibold">{section.title}</h2>
                    {section.description ? <p className="text-sm text-muted-foreground">{section.description}</p> : null}
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    {section.items.map((family) => (
                      <PackageFamilyCard key={family.name} family={family} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
            <RulesCard title="Package rules" rules={rules} />
          </div>
        )
      }}
    </QueryState>
  )
}

/** Seed images live in /public and use next/image; admin uploads and outside URLs use a plain img. */
function SectionImage({ src }: { src: string }) {
  if (src.startsWith("/")) {
    return <Image src={src} alt="" width={960} height={320} className="h-40 w-full rounded-xl object-cover" />
  }
  // eslint-disable-next-line @next/next/no-img-element -- admin-supplied image URLs are not in the image allow-list
  return <img src={src} alt="" className="h-40 w-full rounded-xl object-cover" />
}

function PackageFamilyCard({ family }: { family: PackageFamily }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{family.name}</CardTitle>
        <div className="flex flex-wrap gap-1.5">
          {family.sample.dogCount === 2 ? <Badge variant="secondary">2 dogs</Badge> : null}
          {family.sample.includesTransport ? <Badge variant="info">Transport included</Badge> : null}
          {family.sample.dayType === "half" ? <Badge variant="outline">Up to 5 hours</Badge> : null}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col divide-y">
        {family.options.map((option) => (
          <div key={option.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <div className="flex flex-col">
              <span className="font-medium">{option.visits} visits</span>
              <span className="text-sm text-muted-foreground">
                Use within {option.validityMonths} month{option.validityMonths === 1 ? "" : "s"} ·{" "}
                <Money cents={Math.round(option.priceCents / option.visits)} /> per visit
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Money cents={option.priceCents} whole className="font-semibold" />
              <Button size="sm" nativeButton={false} render={<Link href={`/packages/${option.id}/checkout`} />}>
                Buy
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
