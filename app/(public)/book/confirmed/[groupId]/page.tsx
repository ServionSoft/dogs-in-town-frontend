import type { Metadata } from "next"

import { ResultPage } from "../../_components/result-page"

export const metadata: Metadata = { title: "Booking confirmed" }

export default async function BookingConfirmedPage({ params }: PageProps<"/book/confirmed/[groupId]">) {
  const { groupId } = await params
  return <ResultPage groupId={groupId} kind="confirmed" />
}
