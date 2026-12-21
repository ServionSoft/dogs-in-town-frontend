"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"

import { ChoiceCard } from "@/components/booking/choice-card"
import { CheckoutPage } from "@/components/checkout/checkout-page"
import { PurchaseLayout } from "@/components/checkout/purchase-layout"
import { usePurchasePayment } from "@/components/checkout/use-purchase-payment"
import { FormTextField } from "@/components/forms/form-text-field"
import { FormTextareaField } from "@/components/forms/form-textarea-field"
import { Money } from "@/components/shared/money"
import { PriceSummary } from "@/components/shared/price-summary"
import { QueryState } from "@/components/shared/query-state"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useApi } from "@/hooks/use-api"
import { getGiftCardCheckout, type GiftCardCheckout as GiftCardCheckoutData } from "@/lib/api/purchase-checkout"
import { purchaseGiftCard } from "@/lib/api/purchases"
import {
  GIFT_MESSAGE_MAX,
  giftCardPurchaseSchema,
  type GiftCardPurchaseInput,
  type GiftCardPurchaseValues,
} from "@/lib/validation/purchases"

export function GiftCardCheckout({ initialProductId }: { initialProductId: string | null }) {
  return (
    <CheckoutPage
      title="Buy a gift card"
      description="Credit for any Dogs in Town service, emailed straight to the recipient."
      backHref="/gift-cards"
      backLabel="Gift cards"
    >
      <GiftCardCheckoutContent initialProductId={initialProductId} />
    </CheckoutPage>
  )
}

function GiftCardCheckoutContent({ initialProductId }: { initialProductId: string | null }) {
  const checkout = useApi("gift-card-checkout", getGiftCardCheckout)
  return (
    <QueryState data={checkout.data} loading={checkout.loading} error={checkout.error} onRetry={checkout.reload}>
      {(data) => <GiftCardForm data={data} initialProductId={initialProductId} />}
    </QueryState>
  )
}

function GiftCardForm({ data, initialProductId }: { data: GiftCardCheckoutData; initialProductId: string | null }) {
  const payment = usePurchasePayment(data.savedCards)
  const initialProduct = data.products.find((product) => product.id === initialProductId) ?? data.products[0]
  const form = useForm<GiftCardPurchaseInput, unknown, GiftCardPurchaseValues>({
    resolver: zodResolver(giftCardPurchaseSchema),
    defaultValues: {
      productId: initialProduct?.id ?? "",
      recipientName: "",
      recipientEmail: "",
      message: "",
      purchaserName: data.purchaser?.name ?? "",
      purchaserEmail: data.purchaser?.email ?? "",
    },
  })
  const productId = useWatch({ control: form.control, name: "productId" })
  const amountCents = data.products.find((product) => product.id === productId)?.amountCents ?? 0

  const submit = form.handleSubmit((values) => payment.pay((card) => purchaseGiftCard(values, card)))

  return (
    <PurchaseLayout
      payment={payment}
      savedCards={data.savedCards}
      cardDescription="Payments are processed securely by Stripe."
      saveCard={data.purchaser ? "optional" : "never"}
      amountCents={amountCents}
      onPay={submit}
      summary={
        <PriceSummary
          lines={[{ label: "Gift card", cents: amountCents }]}
          fullPriceCents={amountCents}
          dueNowCents={amountCents}
          dueInStoreCents={0}
        />
      }
      footnote="The recipient adds the code to their wallet from their account."
    >
      <Card>
        <CardHeader>
          <CardTitle>Amount</CardTitle>
        </CardHeader>
        <CardContent>
          <Controller
            control={form.control}
            name="productId"
            render={({ field }) => (
              <RadioGroup value={field.value} onValueChange={(value) => field.onChange(value as string)}>
                {data.products.map((product) => (
                  <ChoiceCard
                    key={product.id}
                    id={`amount-${product.id}`}
                    title={<Money cents={product.amountCents} whole />}
                    control={<RadioGroupItem value={product.id} id={`amount-${product.id}`} />}
                  />
                ))}
              </RadioGroup>
            )}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Who is it for?</CardTitle>
          <CardDescription>We email the gift card code to the recipient once payment goes through.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <FormTextField control={form.control} name="recipientName" label="Recipient's name" autoComplete="off" />
            <FormTextField
              control={form.control}
              name="recipientEmail"
              label="Recipient's email"
              type="email"
              autoComplete="off"
            />
            <FormTextareaField
              control={form.control}
              name="message"
              label="Message (optional)"
              rows={3}
              maxLength={GIFT_MESSAGE_MAX}
              description={`Up to ${GIFT_MESSAGE_MAX} characters.`}
            />
          </FieldGroup>
        </CardContent>
      </Card>

      {data.purchaser ? null : (
        <Card>
          <CardHeader>
            <CardTitle>Your details</CardTitle>
            <CardDescription>We send your receipt here.</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <FormTextField control={form.control} name="purchaserName" label="Your name" autoComplete="name" />
              <FormTextField
                control={form.control}
                name="purchaserEmail"
                label="Your email"
                type="email"
                autoComplete="email"
              />
            </FieldGroup>
          </CardContent>
        </Card>
      )}
    </PurchaseLayout>
  )
}
