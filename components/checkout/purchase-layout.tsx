"use client"

import { CircleAlertIcon, LockIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"

import { CardSection } from "@/components/checkout/card-section"
import { ThreeDsDialog } from "@/components/checkout/three-ds-dialog"
import type { PurchasePayment } from "@/components/checkout/use-purchase-payment"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import type { SavedCard } from "@/lib/api/card-payments"
import { formatMoney } from "@/lib/format"

type PurchaseLayoutProps = {
  payment: PurchasePayment
  savedCards: SavedCard[]
  cardDescription: string
  saveCard?: ComponentProps<typeof CardSection>["saveCard"]
  amountCents: number
  summary: ReactNode
  footnote?: ReactNode
  onPay: () => void
  /** False hides the card form, for a $0 order after a coupon. */
  cardRequired?: boolean
  children: ReactNode
}

export function PurchaseLayout({
  payment,
  savedCards,
  cardDescription,
  saveCard,
  amountCents,
  summary,
  footnote,
  onPay,
  cardRequired = true,
  children,
}: PurchaseLayoutProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="flex min-w-0 flex-col gap-6">
        {children}
        {cardRequired ? (
          <CardSection
            savedCards={savedCards}
            cardChoice={payment.cardChoice}
            onCardChoiceChange={payment.setCardChoice}
            hostedToken={payment.hostedToken}
            onHostedToken={payment.setHostedToken}
            save={payment.save}
            onSaveChange={payment.setSave}
            description={cardDescription}
            saveCard={saveCard}
          />
        ) : null}
      </div>

      <Card className="lg:sticky lg:top-20">
        <CardHeader>
          <CardTitle>Order summary</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {summary}
          {payment.failure ? (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>Payment not completed</AlertTitle>
              <AlertDescription>{payment.failure}</AlertDescription>
            </Alert>
          ) : null}
          <Button size="lg" onClick={onPay} disabled={payment.pending}>
            {payment.pending ? <Spinner data-icon="inline-start" /> : <LockIcon data-icon="inline-start" />}
            {cardRequired ? `Pay ${formatMoney(amountCents)}` : "Confirm order"}
          </Button>
          {footnote ? <div className="text-xs text-muted-foreground">{footnote}</div> : null}
        </CardContent>
      </Card>

      <ThreeDsDialog
        open={payment.challengeId !== null}
        amountCents={amountCents}
        pending={payment.pending}
        onDecision={payment.decideChallenge}
      />
    </div>
  )
}
