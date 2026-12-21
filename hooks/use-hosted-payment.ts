"use client"

import { useState } from "react"

import { NEW_CARD } from "@/components/checkout/card-section"
import type { CardChoice, SavedCard } from "@/lib/api/card-payments"

export function useHostedPayment(savedCards: SavedCard[], defaultSave = true) {
  const [cardChoice, setCardChoice] = useState(savedCards[0]?.id ?? NEW_CARD)
  const [hostedToken, setHostedToken] = useState<string | null>(null)
  const [save, setSave] = useState(defaultSave)
  const [cardError, setCardError] = useState<string>()

  function readCard(): CardChoice | null {
    setCardError(undefined)
    if (cardChoice !== NEW_CARD) return { kind: "saved", paymentMethodId: cardChoice }
    if (!hostedToken) {
      setCardError("Confirm a payment method before paying.")
      return null
    }
    return { kind: "hosted", token: hostedToken, save }
  }

  return { cardChoice, setCardChoice, hostedToken, setHostedToken, save, setSave, cardError, readCard }
}
