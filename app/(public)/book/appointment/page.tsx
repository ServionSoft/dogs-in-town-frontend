import type { Metadata } from "next"

import { AppointmentStep } from "./_components/appointment-step"

export const metadata: Metadata = { title: "Book: choose appointment" }

export default function BookAppointmentPage() {
  return <AppointmentStep />
}
