"use client"

import { ArrowLeftIcon, CircleAlertIcon, LockIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { WizardShell } from "@/components/booking/wizard-shell"
import { CardSection } from "@/components/checkout/card-section"
import { ThreeDsDialog } from "@/components/checkout/three-ds-dialog"
import { PriceSummary } from "@/components/shared/price-summary"
import { QueryState } from "@/components/shared/query-state"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useApi } from "@/hooks/use-api"
import { useBookingDraft } from "@/hooks/use-booking-draft"
import { useHostedPayment } from "@/hooks/use-hosted-payment"
import {
  completeAuthentication,
  createBooking,
  type CardChoice,
  type CreateBookingResult,
} from "@/lib/api/booking-create"
import { getCheckoutOptions, previewCheckout, type CheckoutChoice, type CheckoutOptions } from "@/lib/api/checkout"
import { errorCode, errorMessage } from "@/lib/api/errors"
import { BOOKING_STEPS, draftKey, stepIndex, type BookingDraft } from "@/lib/booking/draft"
import { formatMoney } from "@/lib/format"

import { DiscountSection, NO_REDEMPTION } from "./discount-section"

/** The draft no longer matches what can be booked; the client must change an earlier step. */
const RESTART_CODES = new Set([
  "SLOT_UNAVAILABLE",
  "DOG_NOT_ELIGIBLE",
  "DOG_NOT_FOUND",
  "SITE_UNAVAILABLE",
  "ADD_ON_UNAVAILABLE",
  "CONSENT_REQUIRED",
  "NOT_FOUND",
])

const PREVIOUS_STEP = BOOKING_STEPS[stepIndex("payment") - 1]

export function PaymentStep() {
  return (
    <WizardShell step="payment" title="Review and pay" showSummary={false}>
      <PaymentContent />
    </WizardShell>
  )
}

function PaymentContent() {
  const { draft } = useBookingDraft()
  const options = useApi(`checkout-options:${draftKey(draft)}`, () => getCheckoutOptions(draft))
  return (
    <QueryState data={options.data} loading={options.loading} error={options.error} onRetry={options.reload}>
      {(loaded) => <PaymentForm draft={draft} options={loaded} />}
    </QueryState>
  )
}

function toChoice(redemption: string, couponCode: string | null, useWallet: boolean): CheckoutChoice {
  const [kind, id] = redemption.split(":")
  return {
    redemption: redemption === NO_REDEMPTION ? null : { kind: kind as "pass" | "membership", id },
    couponCode,
    useWallet,
  }
}

function PaymentForm({ draft, options }: { draft: BookingDraft; options: CheckoutOptions }) {
  const router = useRouter()
  const [redemption, setRedemption] = useState(NO_REDEMPTION)
  const [couponCode, setCouponCode] = useState<string | null>(null)
  const [useWallet, setUseWallet] = useState(false)
  const payment = useHostedPayment(options.savedCards, true)
  const [challengeId, setChallengeId] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()

  const choice = toChoice(redemption, couponCode, useWallet)
  const preview = useApi(`checkout:${draftKey(draft)}:${JSON.stringify(choice)}`, () => previewCheckout(draft, choice))
  const totals = preview.data
  const needsCard = (totals?.dueNowCents ?? 0) > 0 || options.cardRequiredForBalance
  const isRequest = options.flow === "request"

  function handleResult(result: CreateBookingResult) {
    if (result.outcome === "requires_action") {
      setChallengeId(result.challengeId)
      return
    }
    if (result.outcome === "requires_checkout") {
      window.location.assign(result.checkoutUrl)
      return
    }
    router.replace(`/book/requested/${result.groupId}`)
  }

  function handleError(error: unknown) {
    const code = errorCode(error)
    if (code && RESTART_CODES.has(code)) {
      router.push(`/book/error?code=${encodeURIComponent(code)}`)
      return
    }
    setFailure(errorMessage(error))
  }

  async function pay() {
    setFailure(undefined)
    let card: CardChoice | null = null
    if (needsCard) {
      card = payment.readCard()
      if (!card) {
        setFailure(payment.cardError)
        return
      }
    }
    setPending(true)
    try {
      handleResult(await createBooking(draft, { ...choice, card }))
    } catch (error) {
      handleError(error)
    } finally {
      setPending(false)
    }
  }

  async function decideChallenge(approved: boolean) {
    if (!challengeId) return
    setPending(true)
    try {
      const result = await completeAuthentication(challengeId, approved)
      setChallengeId(null)
      handleResult(result)
    } catch (error) {
      setChallengeId(null)
      handleError(error)
    } finally {
      setPending(false)
    }
  }

  const payLabel = !totals
    ? "Pay"
    : totals.dueNowCents === 0
      ? isRequest
        ? "Send request"
        : "Confirm booking"
      : `${isRequest ? "Send request and pay" : "Pay"} ${formatMoney(totals.dueNowCents)}`

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="flex min-w-0 flex-col gap-6">
        <DiscountSection
          redemptions={options.redemptions}
          redemption={redemption}
          onRedemptionChange={(value) => {
            setRedemption(value)
            setCouponCode(null)
          }}
          couponCode={couponCode}
          checkCoupon={async (code) => {
            await previewCheckout(draft, toChoice(NO_REDEMPTION, code, useWallet))
          }}
          onCouponChange={setCouponCode}
          walletBalanceCents={options.walletBalanceCents}
          useWallet={useWallet}
          onUseWalletChange={setUseWallet}
        />
        {needsCard ? (
          <CardSection
            savedCards={options.savedCards}
            cardChoice={payment.cardChoice}
            onCardChoiceChange={payment.setCardChoice}
            hostedToken={payment.hostedToken}
            onHostedToken={payment.setHostedToken}
            save={payment.save}
            onSaveChange={payment.setSave}
            description={
              options.cardRequiredForBalance
                ? "We save your payment method to pay the balance after your visit, as set out in the terms."
                : "Payments are processed securely. Card details stay in the hosted payment form."
            }
          />
        ) : null}
        <Button variant="ghost" className="self-start" render={<Link href={PREVIOUS_STEP.path} />} nativeButton={false}>
          <ArrowLeftIcon data-icon="inline-start" />
          Back
        </Button>
      </div>

      <Card className="lg:sticky lg:top-20">
        <CardHeader>
          <CardTitle>Order summary</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {totals ? (
            <PriceSummary
              lines={totals.lines}
              fullPriceCents={totals.fullPriceCents}
              dueNowCents={totals.dueNowCents}
              dueInStoreCents={totals.dueInStoreCents}
              walletCreditCents={totals.walletAppliedCents}
            />
          ) : preview.error ? (
            <p className="text-sm text-destructive">{preview.error.message}</p>
          ) : (
            <Skeleton className="h-40 w-full" />
          )}
          {failure ? (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>Payment not completed</AlertTitle>
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          ) : null}
          <Button size="lg" onClick={pay} disabled={pending || !totals}>
            {pending ? <Spinner data-icon="inline-start" /> : <LockIcon data-icon="inline-start" />}
            {payLabel}
          </Button>
          {isRequest ? (
            <p className="text-xs text-muted-foreground">Staff confirm requests by email, usually within one business day.</p>
          ) : null}
        </CardContent>
      </Card>

      <ThreeDsDialog
        open={challengeId !== null}
        amountCents={totals?.dueNowCents ?? 0}
        pending={pending}
        onDecision={decideChallenge}
      />
    </div>
  )
}
