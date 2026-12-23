"use client"

import { DogIcon, PlusIcon } from "lucide-react"
import Link from "next/link"

import { DogAvatar } from "@/components/shared/dog-avatar"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useApi } from "@/hooks/use-api"
import { listCategories } from "@/lib/api/catalogue"
import { listMyDogs } from "@/lib/api/dogs"
import { bandForWeight } from "@/lib/booking-math"
import { formatWeightBand } from "@/lib/format"
import { INTRO_STATUS } from "@/lib/status"
import type { WeightBand } from "@/lib/types"

export function DogsList() {
  const dogs = useApi("my-dogs", listMyDogs)
  const services = useApi("groom-bands", listCategories)
  const bands: WeightBand[] =
    services.data?.find((category) => category.serviceLine === "grooming")?.weightBands ?? []

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Dogs"
        description="Photos, size and intro status for the dogs on your account."
        actions={
          <Button render={<Link href="/account/dogs/new" />} nativeButton={false}>
            <PlusIcon data-icon="inline-start" />
            Add a dog
          </Button>
        }
      />
      <QueryState data={dogs.data} loading={dogs.loading} error={dogs.error} onRetry={dogs.reload}>
        {(items) =>
          items.length === 0 ? (
            <EmptyState
              icon={DogIcon}
              title="No dogs yet"
              description="Add your dog to start booking."
              action={
                <Button render={<Link href="/account/dogs/new" />} nativeButton={false}>
                  Add a dog
                </Button>
              }
            />
          ) : (
            <ul className="grid gap-3">
              {items.map((dog) => {
                const band = bands.length ? bandForWeight(bands, dog.weightKg) : null
                return (
                  <li key={dog.id}>
                    <Link href={`/account/dogs/${dog.id}`}>
                      <Card className="transition-colors hover:bg-muted/40">
                        <CardContent className="flex flex-wrap items-center justify-between gap-3">
                          <span className="flex items-center gap-3">
                            <DogAvatar dog={dog} />
                            <span className="flex flex-col">
                              <span className="font-medium">{dog.name}</span>
                              <span className="text-sm text-muted-foreground">
                                {dog.breed}
                                {band ? ` · ${band.label} (${formatWeightBand(band.minKg, band.maxKg)})` : ` · ${dog.weightKg} kg`}
                              </span>
                            </span>
                          </span>
                          <StatusBadge status={dog.introStatus} map={INTRO_STATUS} />
                        </CardContent>
                      </Card>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )
        }
      </QueryState>
    </div>
  )
}
