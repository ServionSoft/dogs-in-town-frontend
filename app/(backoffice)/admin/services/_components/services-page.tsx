"use client"

import { ChevronRightIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { DataTable, type Column } from "@/components/shared/data-table"
import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useApi } from "@/hooks/use-api"
import { listCategories } from "@/lib/api/catalogue"
import { fromPriceCents } from "@/lib/catalogue-display"
import type { ServiceCategory } from "@/lib/types"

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
