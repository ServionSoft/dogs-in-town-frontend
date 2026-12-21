import type { Metadata } from "next"

import { BookingDetailPage } from "./_components/booking-detail-page"

export const metadata: Metadata = { title: "Booking" }

export default async function Page({ params }: PageProps<"/account/bookings/[id]">) {
  const { id } = await params
  return <BookingDetailPage bookingId={id} />
}
