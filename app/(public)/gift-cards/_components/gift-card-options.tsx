"use client"

import { GiftIcon } from "lucide-react"
import Link from "next/link"

import { Money } from "@/components/shared/money"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { useApi } from "@/hooks/use-api"
import { listGiftCardProducts } from "@/lib/api/catalogue"

export function GiftCardOptions() {
  const products = useApi("gift-card-products", listGiftCardProducts)

  return (
    <QueryState {...products} onRetry={products.reload}>
      {(items) => (
        <div className="grid gap-4 sm:grid-cols-3">
          {items.map((product) => (
            <Card key={product.id}>
              <CardHeader>
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <GiftIcon className="size-5" />
                </span>
                <CardTitle className="text-3xl">
                  <Money cents={product.amountCents} whole />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Credit for any Dogs in Town service.
              </CardContent>
              <CardFooter>
                <Button
                  className="w-full"
                  nativeButton={false}
                  render={<Link href={`/gift-cards/checkout?product=${product.id}`} />}
                >
                  Buy gift card
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </QueryState>
  )
}
