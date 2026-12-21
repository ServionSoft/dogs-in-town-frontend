import type { Metadata } from "next"

import { DetailsStep } from "./_components/details-step"

export const metadata: Metadata = { title: "Book: your details" }

export default function BookDetailsPage() {
  return <DetailsStep />
}
