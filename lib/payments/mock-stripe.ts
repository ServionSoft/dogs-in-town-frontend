import type { CardBrand } from "@/lib/types"
import type { CardOutcome } from "@/lib/mock/test-cards"

/**
 * Mock stand-in for Stripe Elements / Payment Element.
 * The portal never receives a card number or CVC. A later Stripe integration
 * replaces `confirmHostedPaymentMethod` with `stripe.createPaymentMethod`.
 */

export type HostedScenario = "succeeds" | "requires_action" | "declined" | "insufficient_funds" | "unavailable"

export type HostedPaymentMethod = {
  token: string
  brand: CardBrand
  last4: string
  expMonth: number
  expYear: number
  outcome: CardOutcome
}

export const HOSTED_SCENARIOS: { id: HostedScenario; label: string; description: string }[] = [
  { id: "succeeds", label: "Visa ending 4242", description: "Payment succeeds" },
  { id: "requires_action", label: "Visa ending 3184", description: "Bank asks you to verify" },
  { id: "declined", label: "Visa ending 0002", description: "Card is declined" },
  { id: "insufficient_funds", label: "Visa ending 9995", description: "Insufficient funds" },
  { id: "unavailable", label: "Payment form unavailable", description: "Stripe could not load" },
]

const SCENARIO_METHOD: Record<Exclude<HostedScenario, "unavailable">, Omit<HostedPaymentMethod, "token">> = {
  succeeds: { brand: "visa", last4: "4242", expMonth: 12, expYear: 2030, outcome: "succeeds" },
  requires_action: { brand: "visa", last4: "3184", expMonth: 12, expYear: 2030, outcome: "requires_action" },
  declined: { brand: "visa", last4: "0002", expMonth: 12, expYear: 2030, outcome: "declined" },
  insufficient_funds: { brand: "visa", last4: "9995", expMonth: 12, expYear: 2030, outcome: "insufficient_funds" },
}

const issued = new Map<string, HostedPaymentMethod>()

export function confirmHostedPaymentMethod(scenario: HostedScenario): HostedPaymentMethod {
  if (scenario === "unavailable") {
    throw new Error("PAYMENT_UNAVAILABLE")
  }
  const token = `pm_mock_${crypto.randomUUID()}`
  const method = { token, ...SCENARIO_METHOD[scenario] }
  issued.set(token, method)
  return method
}

export function readHostedPaymentMethod(token: string) {
  return issued.get(token) ?? null
}
