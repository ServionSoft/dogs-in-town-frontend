import type { Metadata } from "next"

import { CancelPage } from "./_components/cancel-page"

export const metadata: Metadata = { title: "Cancel booking" }

export default async function Page({ params }: PageProps<"/account/bookings/[id]/cancel">) {
  const { id } = await params
  return <CancelPage bookingId={id} />
}
