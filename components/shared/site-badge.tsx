import { MapPinIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"

export function SiteBadge({ name }: { name: string }) {
  return (
    <Badge variant="outline">
      <MapPinIcon data-icon="inline-start" />
      {name}
    </Badge>
  )
}
