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
import { createTransportZone, updateTransportZone } from "@/lib/api/admin-content"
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
            <CreateZone hubs={(sites.data ?? []).filter((site) => site.isTransportHub)} onCreated={zones.reload} />
            {rows.map((zone) => (
              <ZoneEditor key={zone.id} zone={zone} hubName={sites.data?.find((site) => site.id === zone.hubSiteId)?.name ?? zone.hubSiteId} />
            ))}
          </div>
        )}
      </QueryState>
    </div>
  )
}

function CreateZone({ hubs, onCreated }: { hubs: { id: string; name: string }[]; onCreated: () => void }) {
  const [hubSiteId, setHubSiteId] = useState(hubs[0]?.id ?? "")
  const [name, setName] = useState("")
  const [suburbs, setSuburbs] = useState("")
  const [pickupWindow, setPickupWindow] = useState("")
  const [dropoffWindow, setDropoffWindow] = useState("")
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await createTransportZone({ hubSiteId: hubSiteId || hubs[0]?.id || "", name, suburbsText: suburbs, pickupWindow, dropoffWindow })
      toast.success("Zone created")
      onCreated()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Add a zone"
      footer={
        <Button disabled={pending || hubs.length === 0} onClick={() => void save()}>
          Create zone
        </Button>
      }
    >
      <LabelledField id="new-zone-hub" label="Hub">
        <Input id="new-zone-hub" value={hubSiteId} onChange={(event) => setHubSiteId(event.target.value)} list="zone-hubs" />
        <datalist id="zone-hubs">
          {hubs.map((hub) => (
            <option key={hub.id} value={hub.id}>
              {hub.name}
            </option>
          ))}
        </datalist>
      </LabelledField>
      <LabelledField id="new-zone-name" label="Zone name">
        <Input id="new-zone-name" value={name} onChange={(event) => setName(event.target.value)} />
      </LabelledField>
      <LabelledField id="new-zone-suburbs" label="Suburbs and postcodes" description="One per line.">
        <Textarea id="new-zone-suburbs" rows={4} value={suburbs} onChange={(event) => setSuburbs(event.target.value)} />
      </LabelledField>
      <div className="grid gap-3 sm:grid-cols-2">
        <LabelledField id="new-zone-pickup" label="Pick-up window">
          <Input id="new-zone-pickup" value={pickupWindow} onChange={(event) => setPickupWindow(event.target.value)} />
        </LabelledField>
        <LabelledField id="new-zone-dropoff" label="Drop-off window">
          <Input id="new-zone-dropoff" value={dropoffWindow} onChange={(event) => setDropoffWindow(event.target.value)} />
        </LabelledField>
      </div>
    </AdminSection>
  )
}

function ZoneEditor({ zone, hubName }: { zone: TransportZone; hubName: string }) {
  const [name, setName] = useState(zone.name)
  const [suburbs, setSuburbs] = useState(zone.suburbs.join("\n"))
  const [pickupWindow, setPickupWindow] = useState(zone.pickupWindow ?? "")
  const [dropoffWindow, setDropoffWindow] = useState(zone.dropoffWindow ?? "")
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await updateTransportZone(zone.id, { name, suburbsText: suburbs, pickupWindow, dropoffWindow })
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
      <div className="grid gap-3 sm:grid-cols-2">
        <LabelledField id={`${zone.id}-pickup`} label="Pick-up window">
          <Input id={`${zone.id}-pickup`} value={pickupWindow} onChange={(event) => setPickupWindow(event.target.value)} />
        </LabelledField>
        <LabelledField id={`${zone.id}-dropoff`} label="Drop-off window">
          <Input id={`${zone.id}-dropoff`} value={dropoffWindow} onChange={(event) => setDropoffWindow(event.target.value)} />
        </LabelledField>
      </div>
    </AdminSection>
  )
}
