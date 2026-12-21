import type { Metadata } from "next"

import { PaymentStep } from "./_components/payment-step"

export const metadata: Metadata = { title: "Book: payment" }

export default function BookPaymentPage() {
  return <PaymentStep />
}
