"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { CheckField, LabelledField, SwitchField } from "@/components/backoffice/labelled-field"
import { MoneyInput } from "@/components/backoffice/money-input"
import { OptionSelect } from "@/components/backoffice/option-select"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useApi } from "@/hooks/use-api"
import { createPackage, updatePackage } from "@/lib/api/admin-products"
import { errorMessage } from "@/lib/api/errors"
import { listCategories, listPackageProducts } from "@/lib/api/catalogue"
import { listPackageCategories, type PackageCategoryRow } from "@/lib/api/package-categories"
import type { PackageProduct, ServiceCategory } from "@/lib/types"

const NO_GROUP = "none"

function dollars(cents: number) {
  return (cents / 100).toFixed(2)
}

export function PackagesPage() {
  const products = useApi("admin-packages", listPackageProducts)
  const categories = useApi("admin-package-services", () => listCategories({ includeHidden: true }))
  const groups = useApi("admin-package-groups", () => listPackageCategories({ includeArchived: true }))
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Packages"
        description="Visits, validity, price and which services the pass covers."
      />
      <QueryState data={products.data} loading={products.loading} error={products.error} onRetry={products.reload}>
        {(rows) => (
          <QueryState data={categories.data} loading={categories.loading} error={categories.error} onRetry={categories.reload}>
            {(categoryRows) => (
              <div className="flex flex-col gap-4">
                <CreatePackage categories={categoryRows} groups={groups.data ?? []} onCreated={products.reload} />
                {rows.map((product) => (
                  <PackageEditor key={product.id} product={product} categories={categoryRows} groups={groups.data ?? []} />
                ))}
              </div>
            )}
          </QueryState>
        )}
      </QueryState>
    </div>
  )
}

function CreatePackage({
  categories,
  groups,
  onCreated,
}: {
  categories: ServiceCategory[]
  groups: PackageCategoryRow[]
  onCreated: () => void
}) {
  const [name, setName] = useState("")
  const [familyName, setFamilyName] = useState("")
  const [price, setPrice] = useState("")
  const [categoryIds, setCategoryIds] = useState<string[]>([])
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await createPackage({
        name,
        familyName: familyName || name,
        visits: 5,
        validityMonths: 6,
        price,
        dogCount: 1,
        includesTransport: false,
        includesAdventure: false,
        dayType: "full",
        categoryIds,
        packageCategoryId: groups[0]?.id ?? null,
      })
      toast.success("Package created")
      onCreated()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Add a package"
      description="Creates a 5-visit full-day pass. Edit visits, validity and cover afterwards."
      footer={
        <Button disabled={pending} onClick={() => void save()}>
          Create package
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <LabelledField id="new-package-name" label="Name">
          <Input id="new-package-name" value={name} onChange={(event) => setName(event.target.value)} />
        </LabelledField>
        <LabelledField id="new-package-family" label="Family name">
          <Input id="new-package-family" value={familyName} onChange={(event) => setFamilyName(event.target.value)} />
        </LabelledField>
        <LabelledField id="new-package-price" label="Price">
          <MoneyInput id="new-package-price" value={price} onChange={setPrice} className="w-full" />
        </LabelledField>
      </div>
      <FieldSet>
        <FieldLegend variant="label">Covers these services</FieldLegend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <CheckField
              key={category.id}
              id={`new-package-${category.id}`}
              label={category.name}
              checked={categoryIds.includes(category.id)}
              onCheckedChange={() =>
                setCategoryIds((current) => (current.includes(category.id) ? current.filter((id) => id !== category.id) : [...current, category.id]))
              }
            />
          ))}
        </div>
      </FieldSet>
    </AdminSection>
  )
}

type PackageEditorProps = { product: PackageProduct; categories: ServiceCategory[]; groups: PackageCategoryRow[] }

function PackageEditor({ product, categories, groups }: PackageEditorProps) {
  const [name, setName] = useState(product.name)
  const [visits, setVisits] = useState<5 | 10>(product.visits)
  const [validityMonths, setValidityMonths] = useState(String(product.validityMonths))
  const [price, setPrice] = useState(dollars(product.priceCents))
  const [dogCount, setDogCount] = useState<1 | 2>(product.dogCount)
  const [transport, setTransport] = useState(product.includesTransport)
  const [adventure, setAdventure] = useState(product.includesAdventure)
  const [dayType, setDayType] = useState(product.dayType)
  const [categoryIds, setCategoryIds] = useState(product.categoryIds ?? [])
  const [groupId, setGroupId] = useState(product.packageCategoryId ?? NO_GROUP)
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await updatePackage(product.id, {
        name,
        visits,
        validityMonths: Number(validityMonths),
        price,
        dogCount,
        includesTransport: transport,
        includesAdventure: adventure,
        dayType,
        categoryIds,
        packageCategoryId: groupId === NO_GROUP ? null : groupId,
      })
      toast.success("Package saved")
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  const id = (field: string) => `${product.id}-${field}`

  return (
    <AdminSection
      title={product.name}
      description={`${visits} visits · ${dogCount === 2 ? "2 dogs" : "1 dog"} · valid ${validityMonths} months`}
      footer={
        <Button disabled={pending} onClick={() => void save()}>
          Save package
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <LabelledField id={id("name")} label="Name" className="sm:col-span-2">
          <Input id={id("name")} value={name} onChange={(event) => setName(event.target.value)} />
        </LabelledField>
        <LabelledField id={id("visits")} label="Visits">
          <OptionSelect id={id("visits")} items={VISIT_ITEMS} value={String(visits) as "5" | "10"} onChange={(value) => setVisits(value === "10" ? 10 : 5)} />
        </LabelledField>
        <LabelledField id={id("validity")} label="Valid for (months)">
          <Input id={id("validity")} inputMode="numeric" value={validityMonths} onChange={(event) => setValidityMonths(event.target.value)} />
        </LabelledField>
        <LabelledField id={id("price")} label="Price">
          <MoneyInput id={id("price")} value={price} onChange={setPrice} className="w-full" />
        </LabelledField>
        <LabelledField id={id("dogs")} label="Dogs">
          <OptionSelect id={id("dogs")} items={DOG_ITEMS} value={String(dogCount) as "1" | "2"} onChange={(value) => setDogCount(value === "2" ? 2 : 1)} />
        </LabelledField>
        <LabelledField id={id("day")} label="Day type" className="sm:col-span-2">
          <OptionSelect id={id("day")} items={DAY_ITEMS} value={dayType} onChange={setDayType} />
        </LabelledField>
        <LabelledField id={id("group")} label="Shop category" className="sm:col-span-2">
          <OptionSelect
            id={id("group")}
            items={[
              ...groups.map((group) => ({ value: group.id, label: group.archived ? `${group.title} (archived)` : group.title })),
              { value: NO_GROUP, label: "No category (More packages)" },
            ]}
            value={groupId}
            onChange={setGroupId}
          />
        </LabelledField>
        <div className="flex flex-wrap items-end gap-6 pb-2 sm:col-span-2 lg:col-span-2">
          <SwitchField id={id("transport")} label="Includes transport" checked={transport} onCheckedChange={setTransport} />
          <SwitchField id={id("adventure")} label="Includes adventure" checked={adventure} onCheckedChange={setAdventure} />
        </div>
      </div>
      <FieldSet>
        <FieldLegend variant="label">Covers these services</FieldLegend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <CheckField
              key={category.id}
              id={id(`category-${category.id}`)}
              label={category.name}
              checked={categoryIds.includes(category.id)}
              onCheckedChange={() =>
                setCategoryIds((current) =>
                  current.includes(category.id) ? current.filter((item) => item !== category.id) : [...current, category.id]
                )
              }
            />
          ))}
        </div>
      </FieldSet>
    </AdminSection>
  )
}

const VISIT_ITEMS = [
  { value: "5" as const, label: "5 visits" },
  { value: "10" as const, label: "10 visits" },
]

const DOG_ITEMS = [
  { value: "1" as const, label: "1 dog" },
  { value: "2" as const, label: "2 dogs" },
]

const DAY_ITEMS: { value: PackageProduct["dayType"]; label: string }[] = [
  { value: "full", label: "Full day" },
  { value: "half", label: "Half day" },
  { value: "adventure_only", label: "Adventure only" },
]
