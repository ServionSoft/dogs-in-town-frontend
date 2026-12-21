import type { CardBrand } from "@/lib/types"

export type CardOutcome = "succeeds" | "requires_action" | "declined" | "insufficient_funds"

/** Mirrors Stripe's test cards so the demo can show every checkout path. */
export const TEST_CARDS: { number: string; outcome: CardOutcome; description: string }[] = [
  { number: "4242 4242 4242 4242", outcome: "succeeds", description: "Payment succeeds" },
  { number: "4000 0027 6000 3184", outcome: "requires_action", description: "Bank asks you to verify (3D Secure)" },
  { number: "4000 0000 0000 0002", outcome: "declined", description: "Card is declined" },
  { number: "4000 0000 0000 9995", outcome: "insufficient_funds", description: "Insufficient funds" },
]

export function testCardOutcome(digits: string): CardOutcome {
  return TEST_CARDS.find((card) => card.number.replace(/\s+/g, "") === digits)?.outcome ?? "succeeds"
}

export function cardBrand(digits: string): CardBrand {
  if (digits.startsWith("3")) return "amex"
  if (digits.startsWith("5") || digits.startsWith("2")) return "mastercard"
  return "visa"
}
