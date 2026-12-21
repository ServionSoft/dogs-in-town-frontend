import type { Metadata } from "next"

import { StaffBookingPage } from "./_components/staff-booking-page"

export const metadata: Metadata = { title: "Booking" }

export default async function Page({ params }: PageProps<"/staff/bookings/[id]">) {
  const { id } = await params
  return <StaffBookingPage bookingId={id} />
}
