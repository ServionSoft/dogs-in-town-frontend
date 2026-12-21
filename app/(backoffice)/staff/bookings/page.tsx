import type { Metadata } from "next"

import { StaffBookingsPage } from "./_components/bookings-page"

export const metadata: Metadata = { title: "Bookings" }

export default function Page() {
  return <StaffBookingsPage />
}
