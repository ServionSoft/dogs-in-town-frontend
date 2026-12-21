import type { Metadata } from "next"

import { ReschedulePage } from "./_components/reschedule-page"

export const metadata: Metadata = { title: "Reschedule" }

export default async function Page({ params }: PageProps<"/account/bookings/[id]/reschedule">) {
  const { id } = await params
  return <ReschedulePage bookingId={id} />
}
