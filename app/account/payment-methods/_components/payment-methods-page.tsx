"use client"

import { useState } from "react"
import { toast } from "sonner"

import { CardSection, NEW_CARD } from "@/components/checkout/card-section"
import { ThreeDsDialog } from "@/components/checkout/three-ds-dialog"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useApi } from "@/hooks/use-api"
import { useHostedPayment } from "@/hooks/use-hosted-payment"
import { getMyAccount } from "@/lib/api/clients"
import { listPaymentMethods } from "@/lib/api/commerce"
import { errorMessage } from "@/lib/api/errors"
import { addPaymentMethod, completeCardReplacement, removePaymentMethod, replacePaymentMethod } from "@/lib/api/payment-methods"

const BRANDS = { visa: "Visa", mastercard: "Mastercard", amex: "Amex" } as const

export function PaymentMethodsPage() {
  const account = useApi("my-account", getMyAccount)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Payment methods" description="Cards saved for bookings and weekly membership charges." />
      <QueryState data={account.data} loading={account.loading} error={account.error} onRetry={account.reload}>
        {(me) => <MethodList clientId={me.client.id} />}
      </QueryState>
    </div>
  )
}

function MethodList({ clientId }: { clientId: string }) {
  const methods = useApi(`cards:${clientId}`, () => listPaymentMethods(clientId))
  const [replacing, setReplacing] = useState<string | null>(null)
  return (
    <QueryState data={methods.data} loading={methods.loading} error={methods.error} onRetry={methods.reload}>
      {(cards) =>
        cards.length === 0 ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">No card saved. Add one on Stripe Checkout. This portal never stores card numbers.</p>
            <Button
              className="self-start"
              onClick={async () => {
                try {
                  await addPaymentMethod()
                } catch (error) {
                  toast.error(errorMessage(error))
                }
              }}
            >
              Add a card
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {cards.map((card) => (
              <Card key={card.id}>
                <CardHeader>
                  <CardTitle>
                    {BRANDS[card.brand]} ending {card.last4}
                  </CardTitle>
                  <CardDescription>
                    Expires {String(card.expMonth).padStart(2, "0")}/{String(card.expYear).slice(-2)}
                    {card.isDefault ? " · Default" : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => setReplacing(replacing === card.id ? null : card.id)}>
                      Replace
                    </Button>
                    <ConfirmDialog
                      title="Remove this card?"
                      description="You can add a card again next time you pay."
                      confirmLabel="Remove card"
                      destructive
                      trigger={<Button variant="ghost">Remove</Button>}
                      onConfirm={async () => {
                        await removePaymentMethod(card.id)
                        toast.success("Card removed")
                        methods.reload()
                      }}
                    />
                  </div>
                  {replacing === card.id ? (
                    <ReplaceForm
                      methodId={card.id}
                      onDone={() => {
                        setReplacing(null)
                        methods.reload()
                      }}
                    />
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )
      }
    </QueryState>
  )
}

function ReplaceForm({ methodId, onDone }: { methodId: string; onDone: () => void }) {
  const payment = useHostedPayment([], true)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()
  const [challengeId, setChallengeId] = useState<string | null>(null)

  async function save() {
    const card = payment.readCard()
    if (!card || card.kind !== "hosted") {
      setFailure(payment.cardError ?? "Confirm a payment method.")
      return
    }
    setPending(true)
    setFailure(undefined)
    try {
      const result = await replacePaymentMethod(methodId, { ...card, save: true })
      if (result.outcome === "requires_action") {
        setChallengeId(result.challengeId)
        return
      }
      toast.success("Card replaced")
      onDone()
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
      await completeCardReplacement(challengeId, approved)
      setChallengeId(null)
      toast.success("Card replaced")
      onDone()
    } catch (error) {
      setChallengeId(null)
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <CardSection
        savedCards={[]}
        cardChoice={NEW_CARD}
        onCardChoiceChange={() => undefined}
        hostedToken={payment.hostedToken}
        onHostedToken={payment.setHostedToken}
        save
        onSaveChange={() => undefined}
        description="The new payment method replaces this one. Memberships keep a card on file."
        saveCard="always"
      />
      {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
      <Button className="self-start" disabled={pending} onClick={() => void save()}>
        Save new card
      </Button>
      <ThreeDsDialog open={challengeId !== null} amountCents={0} pending={pending} onDecision={decide} />
    </>
  )
}
