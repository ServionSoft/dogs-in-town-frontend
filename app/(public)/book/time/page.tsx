import type { Metadata } from "next"

import { TimeStep } from "./_components/time-step"

export const metadata: Metadata = { title: "Book: date and time" }

export default function BookTimePage() {
  return <TimeStep />
}
