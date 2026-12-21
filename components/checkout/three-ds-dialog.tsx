"use client"

import { ShieldCheckIcon } from "lucide-react"

import { Money } from "@/components/shared/money"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"

type ThreeDsDialogProps = {
  open: boolean
  amountCents: number
  pending: boolean
  onDecision: (approved: boolean) => void
}

/** Stands in for the bank's 3D Secure page that Stripe opens in production. */
export function ThreeDsDialog({ open, amountCents, pending, onDecision }: ThreeDsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !pending && onDecision(false)}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheckIcon className="size-5" />
            Verify this payment
          </DialogTitle>
          <DialogDescription>
            Your bank wants to confirm {amountCents > 0 ? <>the payment of <Money cents={amountCents} /></> : "this card"}{" "}
            with Dogs in Town. This is a demo of the 3D Secure step.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" disabled={pending} onClick={() => onDecision(false)}>
            Fail verification
          </Button>
          <Button disabled={pending} onClick={() => onDecision(true)}>
            {pending ? <Spinner data-icon="inline-start" /> : null}
            Approve
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
