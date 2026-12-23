"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { useHostedPayment } from "@/hooks/use-hosted-payment"
import type { CardChoice, SavedCard } from "@/lib/api/card-payments"
import { errorMessage } from "@/lib/api/errors"
import { completePurchaseAuthentication, type PurchaseResult } from "@/lib/api/purchases"
import { purchaseSuccessPath } from "@/lib/purchases/success-path"

export { purchaseSuccessPath }

/** Payment method, 3D Secure and error handling shared by the package, membership and gift card checkouts. */
export function usePurchasePayment(savedCards: SavedCard[]) {
  const router = useRouter()
  const hosted = useHostedPayment(savedCards, true)
  const [challengeId, setChallengeId] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()

  function handleResult(result: PurchaseResult) {
    if (result.outcome === "requires_action") {
      setChallengeId(result.challengeId)
      return
    }
    if (result.outcome === "requires_checkout") return
    router.replace(purchaseSuccessPath(result.purchaseId))
  }

  /** Pass `cardRequired: false` when nothing is due (a coupon took the total to $0). */
  async function pay(submit: (card: CardChoice | null) => Promise<PurchaseResult>, options?: { cardRequired?: boolean }) {
    setFailure(undefined)
    const card = options?.cardRequired === false ? null : hosted.readCard()
    if (card === null && options?.cardRequired !== false) {
      setFailure(hosted.cardError ?? "Confirm a payment method before paying.")
      return
    }
    setPending(true)
    try {
      handleResult(await submit(card))
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  async function decideChallenge(approved: boolean) {
    if (!challengeId) return
    setPending(true)
    try {
      const result = await completePurchaseAuthentication(challengeId, approved)
      setChallengeId(null)
      handleResult(result)
    } catch (error) {
      setChallengeId(null)
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return { ...hosted, challengeId, pending, failure, pay, decideChallenge }
}

export type PurchasePayment = ReturnType<typeof usePurchasePayment>
