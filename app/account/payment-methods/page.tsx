import type { Metadata } from "next"

import { PaymentMethodsPage } from "./_components/payment-methods-page"

export const metadata: Metadata = { title: "Payment methods" }

export default function Page() {
  return <PaymentMethodsPage />
}
