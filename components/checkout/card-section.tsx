"use client"

import { CreditCardIcon, FlaskConicalIcon, LockIcon } from "lucide-react"
import { useState } from "react"

import { ChoiceCard } from "@/components/booking/choice-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import type { SavedCard } from "@/lib/api/card-payments"
import { confirmHostedPaymentMethod, HOSTED_SCENARIOS, type HostedScenario } from "@/lib/payments/mock-stripe"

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
  /** "always" and "never" hide the choice; the description should say what happens to the card. */
  saveCard?: "optional" | "always" | "never"
}

export function CardSection({
  savedCards,
  cardChoice,
  onCardChoiceChange,
  hostedToken,
  onHostedToken,
  save,
  onSaveChange,
  description,
  saveCard = "optional",
}: CardSectionProps) {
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
            onValueChange={(value) => {
              onCardChoiceChange(value as string)
              if (value !== NEW_CARD) onHostedToken(null)
            }}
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
        {cardChoice === NEW_CARD ? (
          <HostedPaymentFields
            hostedToken={hostedToken}
            onHostedToken={onHostedToken}
            save={save}
            onSaveChange={onSaveChange}
            showSave={saveCard === "optional"}
          />
        ) : null}
      </CardContent>
    </Card>
  )
}

function HostedPaymentFields({
  hostedToken,
  onHostedToken,
  save,
  onSaveChange,
  showSave,
}: {
  hostedToken: string | null
  onHostedToken: (token: string | null) => void
  save: boolean
  onSaveChange: (save: boolean) => void
  showSave: boolean
}) {
  const [scenario, setScenario] = useState<HostedScenario>("succeeds")
  const [pending, setPending] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [failure, setFailure] = useState<string>()
  const [readyLabel, setReadyLabel] = useState<string>()

  async function confirm() {
    setPending(true)
    setFailure(undefined)
    setUnavailable(false)
    onHostedToken(null)
    await new Promise((resolve) => setTimeout(resolve, 350))
    try {
      const method = confirmHostedPaymentMethod(scenario)
      onHostedToken(method.token)
      setReadyLabel(`${method.brand === "visa" ? "Visa" : method.brand} ending ${method.last4}`)
    } catch {
      setUnavailable(true)
      setFailure("The payment form is unavailable. Try again in a moment.")
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-4">
      <div className="flex items-center gap-2 text-sm font-medium">
        <LockIcon className="size-4" />
        Secure payment
      </div>
      <p className="text-sm text-muted-foreground">
        Card details are entered in a hosted payment form. This portal never sees or stores a card number or security code.
      </p>
      {unavailable ? (
        <Alert variant="destructive">
          <AlertTitle>Payment form unavailable</AlertTitle>
          <AlertDescription>No payment was taken. Try again, or pay another way if staff offered one.</AlertDescription>
        </Alert>
      ) : null}
      {hostedToken && readyLabel ? (
        <Alert>
          <AlertTitle>Payment method ready</AlertTitle>
          <AlertDescription>{readyLabel}. No payment has been taken yet.</AlertDescription>
        </Alert>
      ) : null}
      {failure && !unavailable ? <p className="text-sm text-destructive">{failure}</p> : null}
      <Alert>
        <FlaskConicalIcon />
        <AlertDescription>
          <p>Demo only. Choose the outcome the hosted form would return. This is not a real charge.</p>
          <RadioGroup className="mt-2" value={scenario} onValueChange={(value) => setScenario(value as HostedScenario)}>
            {HOSTED_SCENARIOS.map((item) => (
              <ChoiceCard
                key={item.id}
                id={`scenario-${item.id}`}
                title={item.label}
                description={item.description}
                control={<RadioGroupItem value={item.id} id={`scenario-${item.id}`} />}
              />
            ))}
          </RadioGroup>
        </AlertDescription>
      </Alert>
      {showSave ? (
        <Field orientation="horizontal">
          <Checkbox id="save-card" checked={save} onCheckedChange={(checked) => onSaveChange(checked === true)} />
          <FieldLabel htmlFor="save-card" className="font-normal">
            Save this payment method for future bookings
          </FieldLabel>
        </Field>
      ) : null}
      <Button type="button" variant="outline" className="self-start" disabled={pending} onClick={() => void confirm()}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        Confirm payment method
      </Button>
    </div>
  )
}
