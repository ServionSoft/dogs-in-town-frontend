"use client"

import { useState } from "react"

import { CheckoutPage } from "@/components/checkout/checkout-page"
import { CardSection, NEW_CARD } from "@/components/checkout/card-section"
import { ThreeDsDialog } from "@/components/checkout/three-ds-dialog"
import { Money } from "@/components/shared/money"
import { QueryState } from "@/components/shared/query-state"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { useApi } from "@/hooks/use-api"
import { useHostedPayment } from "@/hooks/use-hosted-payment"
import { errorMessage } from "@/lib/api/errors"
import { completePayLink, getPaymentLink, payByLink, type PayLinkView } from "@/lib/api/pay-links"

export function PayLinkPage({ token }: { token: string }) {
  const link = useApi(`pay-link:${token}`, () => getPaymentLink(token))
  return (
    <CheckoutPage title="Pay a balance" description="This link pays one outstanding booking." backHref="/" backLabel="Home">
      <QueryState data={link.data} loading={link.loading} error={link.error} onRetry={link.reload}>
        {(view) => <PayForm token={token} initial={view} onPaid={link.reload} />}
      </QueryState>
    </CheckoutPage>
  )
}

function PayForm({ token, initial, onPaid }: { token: string; initial: PayLinkView; onPaid: () => void }) {
  const payment = useHostedPayment([], false)
  const [view, setView] = useState(initial)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()
  const [challengeId, setChallengeId] = useState<string | null>(null)

  async function pay() {
    const card = payment.readCard()
    if (!card || card.kind !== "hosted") {
      setFailure(payment.cardError ?? "Confirm a payment method before paying.")
      return
    }
    setPending(true)
    setFailure(undefined)
    try {
      const result = await payByLink(token, { ...card, save: false })
      if (result.outcome === "requires_checkout") return
      if (result.outcome === "requires_action") {
        setChallengeId(result.challengeId)
        return
      }
      setView(result.view)
      onPaid()
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  async function decide(approved: boolean) {
    if (!challengeId) return
    setPending(true)
    try {
      const result = await completePayLink(challengeId, approved)
      setChallengeId(null)
      setView(result.view)
      onPaid()
    } catch (error) {
      setChallengeId(null)
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {view.title} · {view.reference}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {view.state === "expired" ? (
          <Alert>
            <AlertTitle>This link has expired</AlertTitle>
            <AlertDescription>Ask Dogs in Town to send a new one.</AlertDescription>
          </Alert>
        ) : null}
        {view.state === "paid" ? (
          <Alert>
            <AlertTitle>This balance is paid</AlertTitle>
            <AlertDescription>There is nothing left to pay on this booking.</AlertDescription>
          </Alert>
        ) : null}
        {view.state === "payable" ? (
          <>
            <p className="text-sm">
              Amount due: <Money cents={view.amountCents} />
            </p>
            <CardSection
              savedCards={[]}
              cardChoice={NEW_CARD}
              onCardChoiceChange={() => undefined}
              hostedToken={payment.hostedToken}
              onHostedToken={payment.setHostedToken}
              save={false}
              onSaveChange={() => undefined}
              description="Payments are processed securely. Card details stay in the hosted payment form."
              saveCard="never"
            />
            {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
            <Button disabled={pending} onClick={() => void pay()}>
              {pending ? <Spinner data-icon="inline-start" /> : null}
              Pay <Money cents={view.amountCents} />
            </Button>
          </>
        ) : null}
        <ThreeDsDialog open={challengeId !== null} amountCents={view.amountCents} pending={pending} onDecision={decide} />
      </CardContent>
    </Card>
  )
}
