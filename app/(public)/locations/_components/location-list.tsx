"use client"

import { ClockIcon, MapPinIcon, TruckIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useApi } from "@/hooks/use-api"
import { listLocations } from "@/lib/api/catalogue"

export function LocationList() {
  const locations = useApi("locations", listLocations)

  return (
    <QueryState {...locations} onRetry={locations.reload}>
      {(sites) => (
        <div className="grid gap-4 md:grid-cols-2">
          {sites.map((site) => (
            <Card key={site.id}>
              {site.imageUrl ? (
                <Image
                  src={site.imageUrl}
                  alt={`${site.name} shop`}
                  width={640}
                  height={320}
                  className="h-44 w-full rounded-t-xl object-cover"
                />
              ) : null}
              <CardHeader>
                <CardTitle>{site.name}</CardTitle>
                <CardDescription className="flex flex-col gap-1">
                  <span className="flex items-center gap-1.5">
                    <MapPinIcon className="size-4" />
                    {site.address}, {site.suburb} NSW {site.postcode}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <ClockIcon className="size-4" />
                    {site.openingHours}
                  </span>
                </CardDescription>
                {site.isTransportHub ? (
                  <CardAction>
                    <Badge variant="info">
                      <TruckIcon data-icon="inline-start" />
                      Transport hub
                    </Badge>
                  </CardAction>
                ) : null}
              </CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {site.services.map((service) => (
                  <Badge key={service.id} variant="secondary" render={<Link href={`/services/${service.slug}`} />}>
                    {service.name}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </QueryState>
  )
}
