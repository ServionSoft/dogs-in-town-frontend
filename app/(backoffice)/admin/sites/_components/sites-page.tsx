"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { CheckField, LabelledField, SwitchField } from "@/components/backoffice/labelled-field"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useApi } from "@/hooks/use-api"
import { restoreSeedCatalogue } from "@/lib/api/admin-content"
import { createSite, updateSite } from "@/lib/api/admin-services"
import { errorMessage } from "@/lib/api/errors"
import { listCategories, listSites } from "@/lib/api/catalogue"
import type { ServiceCategory, Site } from "@/lib/types"
import type { SiteInput } from "@/lib/validation/admin"

export function SitesPage() {
  const sites = useApi("admin-sites", listSites)
  const categories = useApi("admin-site-categories", () => listCategories({ includeHidden: true }))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Sites"
        description="Address, hours, the Acuity calendar id, and which services each shop offers."
        actions={
          <ConfirmDialog
            trigger={<Button variant="outline">Restore seeded catalogue</Button>}
            title="Restore the seeded catalogue?"
            description="This restores seeded catalogue rows. Existing customer bookings are kept."
            confirmLabel="Restore"
            destructive
            onConfirm={async () => {
              await restoreSeedCatalogue()
              toast.success("Seeded catalogue restored")
              sites.reload()
              categories.reload()
            }}
          />
        }
      />
      <QueryState data={sites.data} loading={sites.loading} error={sites.error} onRetry={sites.reload}>
        {(siteRows) => (
          <QueryState data={categories.data} loading={categories.loading} error={categories.error} onRetry={categories.reload}>
            {(categoryRows) => (
              <div className="flex flex-col gap-4">
                <CreateSite categories={categoryRows} onCreated={sites.reload} />
                {siteRows.map((site) => (
                  <SiteEditor key={site.id} site={site} categories={categoryRows} />
                ))}
              </div>
            )}
          </QueryState>
        )}
      </QueryState>
    </div>
  )
}

function CreateSite({ categories, onCreated }: { categories: ServiceCategory[]; onCreated: () => void }) {
  const [form, setForm] = useState<SiteInput>({
    name: "",
    address: "",
    suburb: "",
    postcode: "",
    openingHours: "",
    categoryIds: [],
    isTransportHub: false,
    acuityCalendarId: "",
    dayCapacity: 1,
  })
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await createSite(form)
      toast.success("Site created")
      onCreated()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Add a site"
      description="New shops appear in the site switcher after a refresh."
      footer={
        <Button disabled={pending} onClick={() => void save()}>
          Create site
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <LabelledField id="new-site-name" label="Name">
          <Input id="new-site-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </LabelledField>
        <LabelledField id="new-site-address" label="Address" className="lg:col-span-3">
          <Input id="new-site-address" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
        </LabelledField>
        <LabelledField id="new-site-suburb" label="Suburb">
          <Input id="new-site-suburb" value={form.suburb} onChange={(event) => setForm({ ...form, suburb: event.target.value })} />
        </LabelledField>
        <LabelledField id="new-site-postcode" label="Postcode">
          <Input id="new-site-postcode" value={form.postcode} onChange={(event) => setForm({ ...form, postcode: event.target.value })} />
        </LabelledField>
        <LabelledField id="new-site-hours" label="Opening hours">
          <Input id="new-site-hours" value={form.openingHours} onChange={(event) => setForm({ ...form, openingHours: event.target.value })} />
        </LabelledField>
        <LabelledField id="new-site-capacity" label="Daily capacity">
          <Input
            id="new-site-capacity"
            inputMode="numeric"
            value={String(form.dayCapacity)}
            onChange={(event) => setForm({ ...form, dayCapacity: Number(event.target.value) || 0 })}
          />
        </LabelledField>
      </div>
      <FieldSet>
        <FieldLegend variant="label">Services offered</FieldLegend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <CheckField
              key={category.id}
              id={`new-site-category-${category.id}`}
              label={category.name}
              checked={form.categoryIds.includes(category.id)}
              onCheckedChange={() =>
                setForm((current) => ({
                  ...current,
                  categoryIds: current.categoryIds.includes(category.id)
                    ? current.categoryIds.filter((id) => id !== category.id)
                    : [...current.categoryIds, category.id],
                }))
              }
            />
          ))}
        </div>
      </FieldSet>
    </AdminSection>
  )
}

function SiteEditor({ site, categories }: { site: Site; categories: ServiceCategory[] }) {
  const [form, setForm] = useState<SiteInput>({
    name: site.name,
    address: site.address,
    suburb: site.suburb,
    postcode: site.postcode,
    openingHours: site.openingHours,
    categoryIds: site.categoryIds,
    isTransportHub: site.isTransportHub,
    acuityCalendarId: site.acuityCalendarId ?? "",
    dayCapacity: site.dayCapacity ?? 0,
  })
  const [pending, setPending] = useState(false)

  function toggleCategory(id: string) {
    setForm((current) => ({
      ...current,
      categoryIds: current.categoryIds.includes(id)
        ? current.categoryIds.filter((categoryId) => categoryId !== id)
        : [...current.categoryIds, id],
    }))
  }

  async function save() {
    setPending(true)
    try {
      await updateSite(site.id, form)
      toast.success("Site saved")
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  const id = (field: string) => `${site.id}-${field}`
  const text = (field: "name" | "address" | "suburb" | "postcode" | "openingHours" | "acuityCalendarId", label: string, className?: string) => (
    <LabelledField id={id(field)} label={label} className={className}>
      <Input id={id(field)} value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} />
    </LabelledField>
  )

  return (
    <AdminSection
      title={site.name}
      description={`${site.address}, ${site.suburb}`}
      action={
        <SwitchField
          id={id("hub")}
          label="Doggy Bus hub"
          checked={form.isTransportHub}
          onCheckedChange={(checked) => setForm({ ...form, isTransportHub: checked })}
        />
      }
      footer={
        <Button disabled={pending} onClick={() => void save()}>
          Save site
        </Button>
      }
    >
      <div className="flex gap-4">
        {site.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin-supplied image URLs are not in the image allow-list
          <img src={site.imageUrl} alt="" className="hidden size-28 shrink-0 rounded-lg object-cover ring-1 ring-foreground/10 sm:block" />
        ) : null}
        <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {text("name", "Name")}
          {text("address", "Address", "lg:col-span-3")}
          {text("suburb", "Suburb")}
          {text("postcode", "Postcode")}
          {text("openingHours", "Opening hours")}
          {text("acuityCalendarId", "Acuity calendar id")}
          <LabelledField id={id("capacity")} label="Daily capacity">
            <Input
              id={id("capacity")}
              inputMode="numeric"
              value={String(form.dayCapacity)}
              onChange={(event) => setForm({ ...form, dayCapacity: Number(event.target.value) || 0 })}
            />
          </LabelledField>
        </div>
      </div>
      <FieldSet>
        <FieldLegend variant="label">Services offered</FieldLegend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <CheckField
              key={category.id}
              id={id(`category-${category.id}`)}
              label={category.name}
              checked={form.categoryIds.includes(category.id)}
              onCheckedChange={() => toggleCategory(category.id)}
            />
          ))}
        </div>
      </FieldSet>
    </AdminSection>
  )
}
