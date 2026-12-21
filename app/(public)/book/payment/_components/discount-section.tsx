"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { TicketIcon, XIcon } from "lucide-react"
import { useForm } from "react-hook-form"

import { ChoiceCard } from "@/components/booking/choice-card"
import { FormTextField } from "@/components/forms/form-text-field"
import { Money } from "@/components/shared/money"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { errorMessage } from "@/lib/api/errors"
import type { RedemptionOption } from "@/lib/api/checkout"
import { couponSchema, type CouponInput } from "@/lib/validation/payment"

export const NO_REDEMPTION = "none"

export function redemptionKey(option: Pick<RedemptionOption, "kind" | "id">) {
  return `${option.kind}:${option.id}`
}

type DiscountSectionProps = {
  redemptions: RedemptionOption[]
  redemption: string
  onRedemptionChange: (key: string) => void
  couponCode: string | null
  /** Resolves when the code is valid for this booking; rejects with the reason otherwise. */
  checkCoupon: (code: string) => Promise<void>
  onCouponChange: (code: string | null) => void
  walletBalanceCents: number
  useWallet: boolean
  onUseWalletChange: (value: boolean) => void
}

export function DiscountSection(props: DiscountSectionProps) {
  const { redemptions, redemption, onRedemptionChange, couponCode, walletBalanceCents, useWallet, onUseWalletChange } = props
  const usingRedemption = redemption !== NO_REDEMPTION

  return (
    <Card>
      <CardHeader>
        <CardTitle>Discounts and credit</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {redemptions.length > 0 ? (
          <FieldSet>
            <FieldLegend variant="label">Use a package or membership</FieldLegend>
            <RadioGroup value={redemption} onValueChange={(value) => onRedemptionChange(value as string)}>
              <ChoiceCard
                id="redemption-none"
                title="Don't use one"
                control={<RadioGroupItem value={NO_REDEMPTION} id="redemption-none" />}
              />
              {redemptions.map((option) => {
                const key = redemptionKey(option)
                return (
                  <ChoiceCard
                    key={key}
                    id={`redemption-${key}`}
                    disabled={!!option.unavailableReason}
                    title={option.label}
                    description={option.unavailableReason ?? option.detail}
                    control={
                      <RadioGroupItem
                        value={key}
                        id={`redemption-${key}`}
                        disabled={!!option.unavailableReason || !!couponCode}
                      />
                    }
                  />
                )
              })}
            </RadioGroup>
          </FieldSet>
        ) : null}

        {usingRedemption ? (
          <p className="text-sm text-muted-foreground">Coupons can&apos;t be combined with a package or membership.</p>
        ) : (
          <CouponField {...props} />
        )}

        {walletBalanceCents > 0 ? (
          <Field orientation="horizontal">
            <Switch id="use-wallet" checked={useWallet} onCheckedChange={onUseWalletChange} />
            <FieldLabel htmlFor="use-wallet" className="font-normal">
              Use wallet credit (<Money cents={walletBalanceCents} /> available)
            </FieldLabel>
          </Field>
        ) : null}
      </CardContent>
    </Card>
  )
}

function CouponField({ couponCode, checkCoupon, onCouponChange }: DiscountSectionProps) {
  const form = useForm<CouponInput>({ resolver: zodResolver(couponSchema), defaultValues: { code: "" } })
  const pending = form.formState.isSubmitting

  async function apply(values: CouponInput) {
    const code = values.code.trim().toUpperCase()
    try {
      await checkCoupon(code)
      onCouponChange(code)
      form.reset({ code: "" })
    } catch (error) {
      form.setError("code", { message: errorMessage(error) })
    }
  }

  if (couponCode) {
    return (
      <div className="flex items-center gap-2 text-sm">
        <TicketIcon className="size-4 text-muted-foreground" />
        Coupon <Badge variant="secondary">{couponCode}</Badge> applied
        <Button variant="ghost" size="icon-sm" aria-label="Remove coupon" onClick={() => onCouponChange(null)}>
          <XIcon />
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={form.handleSubmit(apply)} noValidate className="flex items-start gap-2">
      <div className="flex-1">
        <FormTextField control={form.control} name="code" label="Coupon code" autoComplete="off" placeholder="e.g. FREEINTRO" />
      </div>
      <Button type="submit" variant="outline" className="mt-6" disabled={pending}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        Apply
      </Button>
    </form>
  )
}
