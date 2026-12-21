"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"

import { RulesCard } from "@/components/catalogue/rules-card"
import { BillingPreview } from "@/components/checkout/billing-preview"
import { CheckoutPage } from "@/components/checkout/checkout-page"
import { DogChoiceList } from "@/components/checkout/dog-choice-list"
import { PurchaseLayout } from "@/components/checkout/purchase-layout"
import { usePurchasePayment } from "@/components/checkout/use-purchase-payment"
import { FormCheckboxField } from "@/components/forms/form-checkbox-field"
import { FormSelectField } from "@/components/forms/form-select-field"
import { Money } from "@/components/shared/money"
import { QueryState } from "@/components/shared/query-state"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldError } from "@/components/ui/field"
import { useApi } from "@/hooks/use-api"
import { getMembershipCheckout, type MembershipCheckout as MembershipCheckoutData } from "@/lib/api/purchase-checkout"
import { purchaseMembership } from "@/lib/api/purchases"
import { formatDateLong, formatWeekday } from "@/lib/format"
import { membershipBilling } from "@/lib/purchases/rules"
import { membershipPurchaseSchema, type MembershipPurchaseInput } from "@/lib/validation/purchases"

export function MembershipCheckout({ planId }: { planId: string }) {
  return (
    <CheckoutPage title="Start a membership" backHref="/memberships" backLabel="All memberships" requireClient>
      <MembershipCheckoutContent planId={planId} />
    </CheckoutPage>
  )
}

function MembershipCheckoutContent({ planId }: { planId: string }) {
  const checkout = useApi(`membership-checkout:${planId}`, () => getMembershipCheckout(planId))
  return (
    <QueryState data={checkout.data} loading={checkout.loading} error={checkout.error} onRetry={checkout.reload}>
      {(data) => <MembershipForm data={data} />}
    </QueryState>
  )
}

function MembershipForm({ data }: { data: MembershipCheckoutData }) {
  const { plan } = data
  const payment = usePurchasePayment(data.savedCards)
  const form = useForm<MembershipPurchaseInput>({
    resolver: zodResolver(membershipPurchaseSchema),
    defaultValues: { planId: plan.id, dogId: "", startDate: data.startDates[0], acceptTerms: false },
  })
  const startDate = useWatch({ control: form.control, name: "startDate" })
  const billing = membershipBilling(plan, startDate)

  const submit = form.handleSubmit((values) => payment.pay((card) => purchaseMembership(values, card)))

  return (
    <PurchaseLayout
      payment={payment}
      savedCards={data.savedCards}
      cardDescription="Your card stays on file for the weekly charge. You can change it from your account."
      saveCard="always"
      amountCents={billing.dueTodayCents}
      onPay={submit}
      summary={<BillingPreview dueTodayCents={billing.dueTodayCents} upcoming={billing.upcoming} />}
      footnote="Today you pay the setup fee only. Weekly charges start on your joining day."
    >
      <Card>
        <CardHeader>
          <CardTitle>{data.planLabel}</CardTitle>
          <CardDescription>
            {plan.visitsPerWeek} visit{plan.visitsPerWeek === 1 ? "" : "s"} a week · <Money cents={plan.weeklyPriceCents} />{" "}
            a week · setup fee <Money cents={plan.setupFeeCents} /> (2 weeks at full price)
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Which dog is joining?</CardTitle>
          <CardDescription>Memberships are for one dog who has passed the Intro Assessment.</CardDescription>
        </CardHeader>
        <CardContent>
          <Controller
            control={form.control}
            name="dogId"
            render={({ field, fieldState }) => (
              <div className="flex flex-col gap-2">
                <DogChoiceList
                  options={data.dogs}
                  selected={field.value ? [field.value] : []}
                  max={1}
                  onChange={(dogIds) => field.onChange(dogIds[0] ?? "")}
                />
                {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
              </div>
            )}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Joining day</CardTitle>
          <CardDescription>
            Your weekly visits reset and your card is charged every {formatWeekday(startDate)}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FormSelectField
            control={form.control}
            name="startDate"
            label="Start date"
            options={data.startDates.map((date) => ({ value: date, label: formatDateLong(date) }))}
          />
        </CardContent>
      </Card>

      <RulesCard title="Membership rules" rules={data.rules} />

      <FormCheckboxField
        control={form.control}
        name="acceptTerms"
        label="I agree to the membership terms and authorise Dogs in Town to charge my card weekly until I cancel."
      />
    </PurchaseLayout>
  )
}
