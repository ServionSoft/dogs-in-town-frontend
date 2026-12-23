"use client"

import { MapPinIcon, PhoneIcon, PrinterIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { LabelledField } from "@/components/backoffice/labelled-field"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApi } from "@/hooks/use-api"
import { useSession } from "@/hooks/use-session"
import { errorMessage } from "@/lib/api/errors"
import { getTransportRun, setTripStatus, type RunStop } from "@/lib/api/transport-runs"
import { formatDateLong, formatTime, todaySydney } from "@/lib/format"
import type { TripStatus } from "@/lib/types"

const STATUS_LABEL: Record<TripStatus, string> = {
  pending_pickup: "Pending pickup",
  picked_up: "Picked up",
  en_route: "En route",
  dropped_off: "Dropped off",
  completed: "Completed",
}

const STATUS_ITEMS = Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }))

export function TransportPage() {
  const { session } = useSession()
  const [date, setDate] = useState(todaySydney)
  const siteId = session?.activeSiteId ?? null
  const run = useApi(siteId && date ? `transport:${siteId}:${date}` : null, () => getTransportRun(date))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Transport"
        description={run.data ? `${run.data.areaName} · ${formatDateLong(run.data.date)}` : "Pick-up and drop-off runs."}
        actions={
          <div className="flex items-end gap-2 print:hidden">
            <LabelledField id="transport-date" label="Date" className="w-44">
              <Input id="transport-date" type="date" className="bg-card" value={date} onChange={(event) => setDate(event.target.value)} />
            </LabelledField>
            <Button variant="outline" onClick={() => window.print()}>
              <PrinterIcon data-icon="inline-start" />
              Print
            </Button>
          </div>
        }
      />
      <QueryState data={run.data} loading={run.loading} error={run.error} onRetry={run.reload}>
        {(data) => (
          <div className="grid items-start gap-8 xl:grid-cols-2">
            <RunList title="Pick-up" window={data.pickupWindow ?? "Window not set"} timeLabel="Pick-up time" stops={data.pickup} empty="No pick-ups." onChanged={run.reload} />
            <RunList title="Drop-off" window={data.dropoffWindow ?? "Window not set"} timeLabel="Drop-off time" stops={data.dropoff} empty="No drop-offs." onChanged={run.reload} />
          </div>
        )}
      </QueryState>
    </div>
  )
}

function stopLabel(count: number) {
  return count === 1 ? "1 stop" : `${count} stops`
}

function RunList({
  title,
  window,
  timeLabel,
  stops,
  empty,
  onChanged,
}: {
  title: string
  window: string
  timeLabel: string
  stops: RunStop[]
  empty: string
  onChanged: () => void
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
        {title}
        <span className="text-sm font-normal text-muted-foreground">{window}</span>
        <Badge variant="secondary" className="ml-auto">
          {stopLabel(stops.length)}
        </Badge>
      </h2>
      {stops.length === 0 ? <p className="rounded-xl bg-card p-4 text-sm text-muted-foreground ring-1 ring-foreground/10">{empty}</p> : null}
      <ol className="flex flex-col gap-3">
        {stops.map((stop, index) => (
          <li key={`${title}-${stop.bookingId}`} className="flex gap-3 rounded-xl bg-card p-4 text-sm ring-1 ring-foreground/10 print:break-inside-avoid">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {index + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="font-medium">
                {timeLabel}: {formatTime(stop.time)} · {stop.dogName}
                <span className="ml-2 font-normal text-muted-foreground">{stop.clientName}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <MapPinIcon className="size-3.5 text-muted-foreground" aria-hidden />
                {stop.address}
              </p>
              <a href={`tel:${stop.phone.replace(/\s/g, "")}`} className="flex w-fit items-center gap-1.5 text-primary hover:underline">
                <PhoneIcon className="size-3.5" aria-hidden />
                {stop.phone}
              </a>
              {stop.notes ? <p className="text-muted-foreground">{stop.notes}</p> : null}
              <p className="font-mono text-xs text-muted-foreground">{stop.reference}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1 print:hidden">
                <Badge variant="outline">{STATUS_LABEL[stop.status]}</Badge>
                <Select
                  items={STATUS_ITEMS}
                  value={stop.status}
                  onValueChange={(value) => {
                    if (!value || value === stop.status) return
                    void setTripStatus({ bookingId: stop.bookingId, leg: stop.leg, status: value as TripStatus })
                      .then(() => {
                        toast.success(`${stop.dogName}: ${STATUS_LABEL[value as TripStatus]}`)
                        onChanged()
                      })
                      .catch((error: unknown) => toast.error(errorMessage(error)))
                  }}
                >
                  <SelectTrigger aria-label={`Trip status for ${stop.dogName}`} className="w-44">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="hidden print:block">Status: {STATUS_LABEL[stop.status]}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
