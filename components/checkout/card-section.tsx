"use client"

import { CreditCardIcon, LockIcon } from "lucide-react"

import { ChoiceCard } from "@/components/booking/choice-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { SavedCard } from "@/lib/api/card-payments"

export const NEW_CARD = "new"

const BRAND_LABELS: Record<SavedCard["brand"], string> = { visa: "Visa", mastercard: "Mastercard", amex: "Amex" }

type CardSectionProps = {
  savedCards: SavedCard[]
  cardChoice: string
  onCardChoiceChange: (value: string) => void
  hostedToken: string | null
  onHostedToken: (token: string | null) => void
  save: boolean
  onSaveChange: (save: boolean) => void
  description: string
  saveCard?: "optional" | "always" | "never"
}

export function CardSection({
  savedCards,
  cardChoice,
  onCardChoiceChange,
  save,
  onSaveChange,
  description,
  saveCard = "optional",
}: CardSectionProps) {
  const stripeReady = Boolean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {savedCards.length > 0 ? (
          <RadioGroup
            value={cardChoice}
            onValueChange={(value) => onCardChoiceChange(value as string)}
          >
            {savedCards.map((card) => (
              <ChoiceCard
                key={card.id}
                id={`card-${card.id}`}
                title={
                  <span className="flex items-center gap-2">
                    <CreditCardIcon className="size-4" />
                    {BRAND_LABELS[card.brand]} ending {card.last4}
                  </span>
                }
                description={`Expires ${String(card.expMonth).padStart(2, "0")}/${String(card.expYear).slice(-2)}`}
                control={<RadioGroupItem value={card.id} id={`card-${card.id}`} />}
              />
            ))}
            <ChoiceCard
              id="card-new"
              title="Use a new payment method"
              control={<RadioGroupItem value={NEW_CARD} id="card-new" />}
            />
          </RadioGroup>
        ) : null}
        {cardChoice === NEW_CARD || savedCards.length === 0 ? (
          <div className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <LockIcon className="size-4" />
              Secure payment
            </div>
            <p className="text-sm text-muted-foreground">
              Card details are entered on Stripe Checkout. This portal never sees or stores a card number or security code.
            </p>
            {stripeReady ? (
              <Alert>
                <AlertTitle>Stripe Checkout</AlertTitle>
                <AlertDescription>You will be redirected to Stripe to complete payment. No charge is made until Stripe confirms it.</AlertDescription>
              </Alert>
            ) : (
              <Alert>
                <AlertTitle>Card payments are not connected</AlertTitle>
                <AlertDescription>
                  Stripe is not configured. You can still send a booking request. No payment will be taken.
                </AlertDescription>
              </Alert>
            )}
            {saveCard === "optional" ? (
              <Field orientation="horizontal">
                <Checkbox id="save-card" checked={save} onCheckedChange={(checked) => onSaveChange(checked === true)} />
                <FieldLabel htmlFor="save-card" className="font-normal">
                  Save this payment method for future bookings
                </FieldLabel>
              </Field>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
