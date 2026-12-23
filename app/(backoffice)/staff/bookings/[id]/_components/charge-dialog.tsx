"use client"

import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"

import { CardSection, NEW_CARD } from "@/components/checkout/card-section"
import { ThreeDsDialog } from "@/components/checkout/three-ds-dialog"
import { Money } from "@/components/shared/money"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { useHostedPayment } from "@/hooks/use-hosted-payment"
import { errorCode, errorMessage } from "@/lib/api/errors"
import type { SavedCard } from "@/lib/api/card-payments"
import { chargeStaffBalance, completeStaffCharge, requestChargeApproval, sendStaffPaymentLink } from "@/lib/api/staff-charges"

type ChargeDialogProps = {
  open: boolean
  bookingId: string
  amountCents: number
  savedCards: SavedCard[]
  onOpenChange: (open: boolean) => void
  onCharged: () => void
}

export function ChargeDialog(props: ChargeDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {props.open ? <ChargeForm {...props} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function ChargeForm({ bookingId, amountCents, savedCards, onOpenChange, onCharged }: ChargeDialogProps) {
  const payment = useHostedPayment(savedCards, false)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()
  const [offerLink, setOfferLink] = useState(false)
  const [needsApproval, setNeedsApproval] = useState(false)
  const [linkPath, setLinkPath] = useState<string>()
  const [challengeId, setChallengeId] = useState<string | null>(null)
  const [challengeAmount, setChallengeAmount] = useState(amountCents)

  async function charge() {
    const choice = payment.cardChoice === NEW_CARD ? payment.readCard() : { kind: "saved" as const, paymentMethodId: payment.cardChoice }
    if (!choice) {
      setFailure(payment.cardError)
      return
    }
    setPending(true)
    setFailure(undefined)
    setNeedsApproval(false)
    try {
      const result = await chargeStaffBalance(bookingId, choice.kind === "hosted" ? { ...choice, save: false } : choice)
      if (result.outcome === "requires_checkout") return
      if (result.outcome === "requires_action") {
        setChallengeId(result.challengeId)
        setChallengeAmount(result.amountCents)
        return
      }
      toast.success("Balance charged")
      onCharged()
      onOpenChange(false)
    } catch (error) {
      setFailure(errorMessage(error))
      setNeedsApproval(errorCode(error) === "APPROVAL_REQUIRED" || errorCode(error) === "OVER_LIMIT")
      setOfferLink(errorCode(error) !== "APPROVAL_REQUIRED" && errorCode(error) !== "OVER_LIMIT")
    } finally {
      setPending(false)
    }
  }

  async function decide(approved: boolean) {
    if (!challengeId) return
    setPending(true)
    try {
      await completeStaffCharge(challengeId, approved)
      setChallengeId(null)
      toast.success("Balance charged")
      onCharged()
      onOpenChange(false)
    } catch (error) {
      setChallengeId(null)
      setFailure(errorMessage(error))
      setOfferLink(true)
    } finally {
      setPending(false)
    }
  }

  async function sendLink() {
    setPending(true)
    try {
      const result = await sendStaffPaymentLink(bookingId)
      setLinkPath(result.path)
      toast.success(result.emailStatus === "accepted" ? "Payment link emailed to the client." : "Payment link recorded. Email was not sent.")
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Charge balance</DialogTitle>
        <DialogDescription>
          This charges the calculated balance of <Money cents={amountCents} />. Staff cannot type a different amount.
        </DialogDescription>
      </DialogHeader>
      <CardSection
        savedCards={savedCards}
        cardChoice={payment.cardChoice}
        onCardChoiceChange={payment.setCardChoice}
        hostedToken={payment.hostedToken}
        onHostedToken={payment.setHostedToken}
        save={false}
        onSaveChange={() => undefined}
        description="The payment method is used for this charge and is not saved. No payment is taken until you charge."
        saveCard="never"
      />
      {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
      {linkPath ? (
        <p className="text-sm">
          Payment link:{" "}
          <Link href={linkPath} className="underline">
            {linkPath}
          </Link>
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} onClick={() => void charge()}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          Charge <Money cents={amountCents} />
        </Button>
        {needsApproval ? (
          <Button
            variant="outline"
            disabled={pending}
            onClick={() =>
              void requestChargeApproval(bookingId)
                .then(() => {
                  toast.success("Sent to a manager for approval")
                  onOpenChange(false)
                })
                .catch((error: unknown) => toast.error(errorMessage(error)))
            }
          >
            Request approval
          </Button>
        ) : null}
        {offerLink ? (
          <Button variant="outline" disabled={pending} onClick={() => void sendLink()}>
            Send payment link
          </Button>
        ) : null}
      </div>
      <ThreeDsDialog open={challengeId !== null} amountCents={challengeAmount} pending={pending} onDecision={decide} />
    </>
  )
}
