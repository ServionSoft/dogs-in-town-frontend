"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField } from "@/components/backoffice/labelled-field"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useApi } from "@/hooks/use-api"
import { updateTransportZone } from "@/lib/api/admin-content"
import { errorMessage } from "@/lib/api/errors"
import { listSites, listTransportZones } from "@/lib/api/catalogue"
import type { TransportZone } from "@/lib/types"

export function ZonesPage() {
  const zones = useApi("admin-zones", listTransportZones)
  const sites = useApi("admin-zone-sites", listSites)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Transport zones" description="Suburbs and postcodes served from each Doggy Bus hub." />
      <QueryState data={zones.data} loading={zones.loading} error={zones.error} onRetry={zones.reload}>
        {(rows) => (
          <div className="grid gap-4 lg:grid-cols-2">
            {rows.map((zone) => (
              <ZoneEditor key={zone.id} zone={zone} hubName={sites.data?.find((site) => site.id === zone.hubSiteId)?.name ?? zone.hubSiteId} />
            ))}
          </div>
        )}
      </QueryState>
    </div>
  )
}

function ZoneEditor({ zone, hubName }: { zone: TransportZone; hubName: string }) {
  const [name, setName] = useState(zone.name)
  const [suburbs, setSuburbs] = useState(zone.suburbs.join("\n"))
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await updateTransportZone(zone.id, { name, suburbsText: suburbs })
      toast.success("Zone saved")
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  const count = suburbs.split("\n").filter((line) => line.trim()).length

  return (
    <AdminSection
      title={`${hubName} hub`}
      description="Clients in these areas can book the Doggy Bus from this site."
      action={<Badge variant="secondary">{count} areas</Badge>}
      footer={
        <Button disabled={pending} onClick={() => void save()}>
          Save zone
        </Button>
      }
    >
      <LabelledField id={`${zone.id}-name`} label="Zone name">
        <Input id={`${zone.id}-name`} value={name} onChange={(event) => setName(event.target.value)} />
      </LabelledField>
      <LabelledField id={`${zone.id}-suburbs`} label="Suburbs and postcodes" description="One per line.">
        <Textarea id={`${zone.id}-suburbs`} rows={6} value={suburbs} onChange={(event) => setSuburbs(event.target.value)} />
      </LabelledField>
    </AdminSection>
  )
}
