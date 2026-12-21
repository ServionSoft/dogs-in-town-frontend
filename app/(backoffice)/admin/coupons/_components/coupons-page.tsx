"use client"

import { PlusIcon, SearchIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { CheckField, LabelledField, SwitchField } from "@/components/backoffice/labelled-field"
import { MoneyInput } from "@/components/backoffice/money-input"
import { OptionSelect } from "@/components/backoffice/option-select"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { DataTable, type Column } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { useApi } from "@/hooks/use-api"
import { listPackageProducts } from "@/lib/api/catalogue"
import { errorMessage } from "@/lib/api/errors"
import {
  createPackageCoupon,
  listPackageCoupons,
  setPackageCouponActive,
  updatePackageCoupon,
  type PackageCouponRow,
} from "@/lib/api/package-coupons"
import { formatDate } from "@/lib/format"
import { PACKAGE_COUPON_STATUS } from "@/lib/status"
import type { CouponDiscountType, CouponUseType, PackageProduct } from "@/lib/types"

const DISCOUNT_TYPES: { value: CouponDiscountType; label: string }[] = [
  { value: "percent", label: "Percent (%)" },
  { value: "fixed_amount", label: "Fixed amount ($)" },
]

const USE_TYPES: { value: CouponUseType; label: string }[] = [
  { value: "one_per_user", label: "Once per client" },
  { value: "number_of_uses", label: "A set number of uses" },
  { value: "unlimited", label: "Unlimited" },
]

function limitText(row: PackageCouponRow) {
  if (row.useType === "one_per_user") return "Once per client"
  if (row.useType === "unlimited") return "Unlimited"
  return `${row.usesLeft ?? 0} of ${row.maxUses ?? 0} left`
}

type Editing = { mode: "new" } | { mode: "edit"; coupon: PackageCouponRow } | null

export function CouponsPage() {
  const [query, setQuery] = useState("")
  const [editing, setEditing] = useState<Editing>(null)
  const coupons = useApi(`admin-coupons:${query.trim().toUpperCase()}`, () => listPackageCoupons({ query }))
  const products = useApi("admin-coupon-packages", listPackageProducts)

  async function toggle(row: PackageCouponRow) {
    try {
      await setPackageCouponActive(row.id, !row.active)
      toast.success(row.active ? "Coupon turned off" : "Coupon turned on")
      coupons.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  const columns: Column<PackageCouponRow>[] = [
    { key: "code", header: "Code", cell: (row) => <span className="font-mono font-medium">{row.code}</span> },
    { key: "discount", header: "Discount", cell: (row) => row.discountLabel },
    { key: "limit", header: "Use limit", cell: (row) => limitText(row) },
    { key: "used", header: "Used", className: "text-right", cell: (row) => row.timesUsed },
    { key: "expires", header: "Ends", cell: (row) => (row.expiresOn ? formatDate(row.expiresOn) : "No end date") },
    {
      key: "packages",
      header: "Packages",
      cell: (row) => `${row.packageIds.length} package${row.packageIds.length === 1 ? "" : "s"}`,
    },
    { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} map={PACKAGE_COUPON_STATUS} /> },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (row) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditing({ mode: "edit", coupon: row })}>
            Edit
          </Button>
          {row.active ? (
            <ConfirmDialog
              trigger={<Button size="sm" variant="ghost">Turn off</Button>}
              title={`Turn off ${row.code}?`}
              description="Clients can no longer use this code. Its history stays, and you can turn it on again."
              confirmLabel="Turn off"
              destructive
              onConfirm={() => toggle(row)}
            />
          ) : (
            <Button size="sm" variant="ghost" onClick={() => void toggle(row)}>
              Turn on
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Coupons"
        description="Discount codes clients can use when they buy a package."
        actions={
          <Button onClick={() => setEditing({ mode: "new" })}>
            <PlusIcon data-icon="inline-start" />
            New coupon
          </Button>
        }
      />
      <InputGroup className="max-w-sm">
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by code" aria-label="Search coupons" />
      </InputGroup>
      <QueryState data={coupons.data} loading={coupons.loading} error={coupons.error} onRetry={coupons.reload}>
        {(rows) => <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} empty="No coupons yet." />}
      </QueryState>
      <Dialog open={editing !== null} onOpenChange={(open) => (open ? null : setEditing(null))}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {editing ? (
            <CouponForm
              key={editing.mode === "edit" ? editing.coupon.id : "new"}
              coupon={editing.mode === "edit" ? editing.coupon : null}
              products={products.data ?? []}
              onClose={() => setEditing(null)}
              onSaved={() => {
                setEditing(null)
                coupons.reload()
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

type CouponFormProps = {
  coupon: PackageCouponRow | null
  products: PackageProduct[]
  onClose: () => void
  onSaved: () => void
}

function CouponForm({ coupon, products, onClose, onSaved }: CouponFormProps) {
  const [code, setCode] = useState(coupon?.code ?? "")
  const [discountType, setDiscountType] = useState<CouponDiscountType>(coupon?.discountType ?? "percent")
  const [percent, setPercent] = useState(coupon?.percentOff ? String(coupon.percentOff) : "")
  const [dollars, setDollars] = useState(coupon?.amountOffCents ? (coupon.amountOffCents / 100).toFixed(2) : "")
  const [useType, setUseType] = useState<CouponUseType>(coupon?.useType ?? "one_per_user")
  const [maxUses, setMaxUses] = useState(coupon?.maxUses ? String(coupon.maxUses) : "")
  const [expiresOn, setExpiresOn] = useState(coupon?.expiresOn ?? "")
  const [packageIds, setPackageIds] = useState<string[]>(coupon?.packageIds ?? [])
  const [active, setActive] = useState(coupon?.active ?? true)
  const [pending, setPending] = useState(false)

  async function save() {
    const input = {
      code,
      discountType,
      discountValue: discountType === "percent" ? percent : dollars,
      useType,
      maxUses: useType === "number_of_uses" && maxUses.trim() ? Number(maxUses) : null,
      expiresOn,
      packageIds,
      active,
    }
    setPending(true)
    try {
      if (coupon) await updatePackageCoupon(coupon.id, input)
      else await createPackageCoupon(input)
      toast.success(coupon ? "Coupon saved" : "Coupon created")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  function togglePackage(id: string) {
    setPackageIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{coupon ? `Edit ${coupon.code}` : "New coupon"}</DialogTitle>
        <DialogDescription>
          {coupon ? `Used ${coupon.timesUsed} time${coupon.timesUsed === 1 ? "" : "s"} so far. Saving keeps this count.` : "Clients type this code when they buy a package."}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <LabelledField id="coupon-code" label="Code" description="Letters and numbers. Saved in capitals.">
          <Input id="coupon-code" value={code} onChange={(event) => setCode(event.target.value)} className="uppercase" />
        </LabelledField>
        <LabelledField id="coupon-ends" label="Last day it works" description="Leave empty for no end date.">
          <Input id="coupon-ends" type="date" value={expiresOn} onChange={(event) => setExpiresOn(event.target.value)} />
        </LabelledField>
        <LabelledField id="coupon-type" label="Discount type">
          <OptionSelect id="coupon-type" items={DISCOUNT_TYPES} value={discountType} onChange={setDiscountType} />
        </LabelledField>
        <LabelledField id="coupon-value" label={discountType === "percent" ? "Percent off" : "Amount off"}>
          {discountType === "percent" ? (
            <InputGroup className="w-32">
              <InputGroupInput id="coupon-value" inputMode="numeric" value={percent} onChange={(event) => setPercent(event.target.value)} />
              <InputGroupAddon align="inline-end">
                <InputGroupText>%</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
          ) : (
            <MoneyInput id="coupon-value" value={dollars} onChange={setDollars} />
          )}
        </LabelledField>
        <LabelledField id="coupon-use" label="How many times it can be used">
          <OptionSelect id="coupon-use" items={USE_TYPES} value={useType} onChange={setUseType} />
        </LabelledField>
        {useType === "number_of_uses" ? (
          <LabelledField id="coupon-max" label="Number of uses">
            <Input id="coupon-max" inputMode="numeric" value={maxUses} onChange={(event) => setMaxUses(event.target.value)} className="w-32" />
          </LabelledField>
        ) : null}
      </div>
      <FieldSet>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLegend variant="label">Works for these packages</FieldLegend>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setPackageIds(products.map((product) => product.id))}>
              Select all
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setPackageIds([])}>
              Clear
            </Button>
          </div>
        </div>
        <div className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
          {products.map((product) => (
            <CheckField
              key={product.id}
              id={`coupon-pkg-${product.id}`}
              label={product.name}
              checked={packageIds.includes(product.id)}
              onCheckedChange={() => togglePackage(product.id)}
            />
          ))}
        </div>
      </FieldSet>
      <SwitchField id="coupon-active" label="Active (clients can use it)" checked={active} onCheckedChange={setActive} />
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={pending} onClick={() => void save()}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {coupon ? "Save coupon" : "Create coupon"}
        </Button>
      </DialogFooter>
    </>
  )
}
