"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { TicketPercentIcon } from "lucide-react"
import { useState } from "react"
import { Controller, useForm } from "react-hook-form"

import { RulesCard } from "@/components/catalogue/rules-card"
import { CheckoutPage } from "@/components/checkout/checkout-page"
import { DogChoiceList } from "@/components/checkout/dog-choice-list"
import { PurchaseLayout } from "@/components/checkout/purchase-layout"
import { usePurchasePayment } from "@/components/checkout/use-purchase-payment"
import { FormCheckboxField } from "@/components/forms/form-checkbox-field"
import { PriceSummary } from "@/components/shared/price-summary"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useApi } from "@/hooks/use-api"
import { errorMessage } from "@/lib/api/errors"
import { checkPackageCoupon, type CouponQuote } from "@/lib/api/package-coupons"
import { getPackageCheckout, type PackageCheckout as PackageCheckoutData } from "@/lib/api/purchase-checkout"
import { purchasePackage } from "@/lib/api/purchases"
import { packagePurchaseSchema, type PackagePurchaseInput } from "@/lib/validation/purchases"

export function PackageCheckout({ productId }: { productId: string }) {
  return (
    <CheckoutPage title="Buy a package" backHref="/packages" backLabel="All packages" requireClient>
      <PackageCheckoutContent productId={productId} />
    </CheckoutPage>
  )
}

function PackageCheckoutContent({ productId }: { productId: string }) {
  const checkout = useApi(`package-checkout:${productId}`, () => getPackageCheckout(productId))
  return (
    <QueryState data={checkout.data} loading={checkout.loading} error={checkout.error} onRetry={checkout.reload}>
      {(data) => <PackageForm data={data} />}
    </QueryState>
  )
}

function PackageForm({ data }: { data: PackageCheckoutData }) {
  const { product } = data
  const payment = usePurchasePayment(data.savedCards)
  const dogLabel = product.dogCount === 1 ? "1 dog" : `${product.dogCount} dogs`
  const form = useForm<PackagePurchaseInput>({
    resolver: zodResolver(
      packagePurchaseSchema.refine((values) => values.dogIds.length === product.dogCount, {
        path: ["dogIds"],
        message: `Choose ${dogLabel}.`,
      })
    ),
    defaultValues: { productId: product.id, dogIds: [], acceptFinalSale: false },
  })

  const [coupon, setCoupon] = useState<CouponQuote | null>(null)
  const totalCents = coupon ? coupon.totalCents : product.priceCents
  const cardRequired = totalCents > 0

  const submit = form.handleSubmit((values) =>
    payment.pay((card) => purchasePackage({ ...values, couponCode: coupon?.code }, card), { cardRequired })
  )

  return (
    <PurchaseLayout
      payment={payment}
      savedCards={data.savedCards}
      cardDescription="Payments are processed securely by Stripe."
      amountCents={totalCents}
      cardRequired={cardRequired}
      onPay={submit}
      summary={
        <PriceSummary
          lines={[
            {
              label: product.name,
              detail: `${product.visits} visits · use within ${product.validityMonths} month${product.validityMonths === 1 ? "" : "s"}`,
              cents: product.priceCents,
            },
            ...(coupon ? [{ label: `Coupon ${coupon.code}`, detail: coupon.discountLabel, cents: -coupon.discountCents }] : []),
          ]}
          fullPriceCents={totalCents}
          dueNowCents={totalCents}
          dueInStoreCents={0}
        />
      }
      footnote="Your package code appears straight after payment and in your account."
    >
      <Card>
        <CardHeader>
          <CardTitle>Which dogs is this for?</CardTitle>
          <CardDescription>This package covers {dogLabel}. Each dog must have passed the Intro Assessment.</CardDescription>
        </CardHeader>
        <CardContent>
          <Controller
            control={form.control}
            name="dogIds"
            render={({ field, fieldState }) => (
              <div className="flex flex-col gap-2">
                <DogChoiceList options={data.dogs} selected={field.value} max={product.dogCount} onChange={field.onChange} />
                {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
              </div>
            )}
          />
        </CardContent>
      </Card>

      <CouponCard productId={product.id} applied={coupon} onChange={setCoupon} />

      <RulesCard title="Package rules" rules={data.rules} />

      <FormCheckboxField
        control={form.control}
        name="acceptFinalSale"
        label="I understand packages are final sale and expire on the date shown after purchase."
      />
    </PurchaseLayout>
  )
}

type CouponCardProps = {
  productId: string
  applied: CouponQuote | null
  onChange: (coupon: CouponQuote | null) => void
}

/** Promo code box, like "Promo code / coupon" on the old portal's package form. */
function CouponCard({ productId, applied, onChange }: CouponCardProps) {
  const [code, setCode] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string>()

  async function apply() {
    if (!code.trim()) {
      setError("Enter a coupon code.")
      return
    }
    setPending(true)
    setError(undefined)
    try {
      onChange(await checkPackageCoupon({ productId, code }))
    } catch (failure) {
      onChange(null)
      setError(errorMessage(failure))
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Coupon</CardTitle>
        <CardDescription>Have a promo code? Add it here before you pay.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {applied ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2 text-sm">
            <span className="flex items-center gap-2">
              <TicketPercentIcon className="size-4 text-primary" aria-hidden />
              <span className="font-medium">{applied.code}</span>
              <span className="text-muted-foreground">{applied.discountLabel}</span>
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onChange(null)
                setCode("")
              }}
            >
              Remove
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault()
                  void apply()
                }
              }}
              placeholder="Coupon code"
              aria-label="Coupon code"
              aria-invalid={error ? true : undefined}
              className="max-w-xs uppercase"
            />
            <Button variant="outline" disabled={pending} onClick={() => void apply()}>
              {pending ? <Spinner data-icon="inline-start" /> : null}
              Apply
            </Button>
          </div>
        )}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </CardContent>
    </Card>
  )
}
