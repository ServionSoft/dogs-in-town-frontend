import { ArrowRightIcon } from "lucide-react"
import Link from "next/link"

import { PaymentBadges } from "@/components/catalogue/payment-badge"
import { Money } from "@/components/shared/money"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { fromPriceCents } from "@/lib/catalogue-display"
import type { ServiceCategory } from "@/lib/types"

export function CategoryCard({ category, lineLabel }: { category: ServiceCategory; lineLabel: string }) {
  return (
    <Card>
      {category.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- admin-supplied image URLs are not in the image allow-list
        <img src={category.imageUrl} alt="" className="h-36 w-full rounded-t-xl object-cover" />
      ) : null}
      <CardHeader>
        <Badge variant="outline">{lineLabel}</Badge>
        <CardTitle>{category.name}</CardTitle>
        <CardDescription>{category.shortDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <PaymentBadges category={category} />
      </CardContent>
      <CardFooter className="mt-auto justify-between">
        <span className="text-sm text-muted-foreground">
          From <Money cents={fromPriceCents(category)} whole className="font-medium text-foreground" />
        </span>
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href={`/services/${category.slug}`} />}
        >
          Details
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      </CardFooter>
    </Card>
  )
}
