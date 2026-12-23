"use client"

import { ChevronRightIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField } from "@/components/backoffice/labelled-field"
import { MoneyInput } from "@/components/backoffice/money-input"
import { OptionSelect } from "@/components/backoffice/option-select"
import { DataTable, type Column } from "@/components/shared/data-table"
import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useApi } from "@/hooks/use-api"
import { createService } from "@/lib/api/admin-services"
import { errorMessage } from "@/lib/api/errors"
import { listCategories } from "@/lib/api/catalogue"
import { fromPriceCents } from "@/lib/catalogue-display"
import type { ServiceCategory, ServiceLine } from "@/lib/types"

const COLUMNS: Column<ServiceCategory>[] = [
  {
    key: "service",
    header: "Service",
    cell: (category) => (
      <span className="flex items-center gap-3">
        {category.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin-supplied image URLs are not in the image allow-list
          <img src={category.imageUrl} alt="" className="size-10 shrink-0 rounded-md object-cover" />
        ) : (
          <span className="size-10 shrink-0 rounded-md bg-muted" aria-hidden />
        )}
        <span className="flex flex-col">
          <span className="font-medium">{category.name}</span>
          <span className="text-xs text-muted-foreground">{category.calendarName}</span>
        </span>
      </span>
    ),
  },
  { key: "prices", header: "Prices", cell: (category) => `${category.variants.length}` },
  {
    key: "from",
    header: "From",
    cell: (category) => (category.variants.length > 0 ? <Money cents={fromPriceCents(category)} /> : "—"),
  },
  {
    key: "visible",
    header: "Visibility",
    cell: (category) => (category.visible ? <Badge variant="success">Visible</Badge> : <Badge variant="outline">Hidden</Badge>),
  },
  {
    key: "edit",
    header: "",
    className: "text-right",
    cell: (category) => (
      <Button size="sm" variant="ghost" nativeButton={false} render={<Link href={`/admin/services/${category.id}`} />}>
        Edit
        <ChevronRightIcon data-icon="inline-end" />
      </Button>
    ),
  },
]

export function ServicesPage() {
  const router = useRouter()
  const categories = useApi("admin-services", () => listCategories({ includeHidden: true }))
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Services" description="One service holds its weight bands, prices, deposit and Acuity appointment types." />
      <CreateService onCreated={(id) => router.push(`/admin/services/${id}`)} />
      <QueryState data={categories.data} loading={categories.loading} error={categories.error} onRetry={categories.reload}>
        {(rows) => (
          <DataTable
            columns={COLUMNS}
            rows={rows}
            rowKey={(category) => category.id}
            onRowClick={(category) => router.push(`/admin/services/${category.id}`)}
            empty="No services yet."
          />
        )}
      </QueryState>
    </div>
  )
}

const LINE_ITEMS: { value: ServiceLine; label: string }[] = [
  { value: "intro", label: "Intro" },
  { value: "playcare", label: "Playcare" },
  { value: "adventures", label: "Adventures" },
  { value: "grooming", label: "Grooming" },
  { value: "boarding", label: "Boarding" },
  { value: "pawties", label: "Pawties" },
  { value: "puppy_yoga", label: "Puppy yoga" },
]

function CreateService({ onCreated }: { onCreated: (id: string) => void }) {
  const [name, setName] = useState("")
  const [shortDescription, setShortDescription] = useState("")
  const [serviceLine, setServiceLine] = useState<ServiceLine>("playcare")
  const [calendarName, setCalendarName] = useState("")
  const [price, setPrice] = useState("")
  const [durationMinutes, setDurationMinutes] = useState("60")
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      const created = await createService({
        name,
        shortDescription,
        serviceLine,
        flow: "request",
        paymentMode: "full",
        calendarName: calendarName || name,
        priceCents: Math.round(Number(price) * 100),
        durationMinutes: Number(durationMinutes) || 60,
      })
      toast.success("Service created")
      onCreated(created.id)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Add a service"
      description="Creates the service with one starting price. Edit bands and deposits afterwards."
      footer={
        <Button disabled={pending} onClick={() => void save()}>
          Create service
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <LabelledField id="new-service-name" label="Name">
          <Input id="new-service-name" value={name} onChange={(event) => setName(event.target.value)} />
        </LabelledField>
        <LabelledField id="new-service-line" label="Service line">
          <OptionSelect id="new-service-line" items={LINE_ITEMS} value={serviceLine} onChange={setServiceLine} />
        </LabelledField>
        <LabelledField id="new-service-calendar" label="Acuity calendar name">
          <Input id="new-service-calendar" value={calendarName} onChange={(event) => setCalendarName(event.target.value)} />
        </LabelledField>
        <LabelledField id="new-service-price" label="Starting price">
          <MoneyInput id="new-service-price" value={price} onChange={setPrice} className="w-full" />
        </LabelledField>
        <LabelledField id="new-service-duration" label="Duration (minutes)">
          <Input id="new-service-duration" inputMode="numeric" value={durationMinutes} onChange={(event) => setDurationMinutes(event.target.value)} />
        </LabelledField>
        <LabelledField id="new-service-description" label="Short description" className="sm:col-span-2 lg:col-span-3">
          <Input id="new-service-description" value={shortDescription} onChange={(event) => setShortDescription(event.target.value)} />
        </LabelledField>
      </div>
    </AdminSection>
  )
}
