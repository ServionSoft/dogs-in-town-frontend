"use client"

import { MapPinIcon } from "lucide-react"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useApi } from "@/hooks/use-api"
import { useSession } from "@/hooks/use-session"
import { setActiveSite } from "@/lib/api/auth"
import { listSites } from "@/lib/api/catalogue"

export function SiteSwitcher() {
  const { session } = useSession()
  const { data: sites } = useApi("sites", listSites)

  if (!session) return null
  if (!sites) return <Skeleton className="h-8 w-40" />

  const items = sites
    .filter((site) => session.siteIds.includes(site.id))
    .map((site) => ({ value: site.id, label: site.name }))

  if (items.length <= 1) {
    return (
      <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <MapPinIcon className="size-4" />
        {items[0]?.label}
      </span>
    )
  }

  return (
    <Select
      items={items}
      value={session.activeSiteId}
      onValueChange={(value) => {
        if (value) setActiveSite(value)
      }}
    >
      <SelectTrigger size="sm" aria-label="Active site">
        <MapPinIcon />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
