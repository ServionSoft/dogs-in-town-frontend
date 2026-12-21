import type { Metadata } from "next"

import { ResultPage } from "../../_components/result-page"

export const metadata: Metadata = { title: "Booking requested" }

export default async function BookingRequestedPage({ params }: PageProps<"/book/requested/[groupId]">) {
  const { groupId } = await params
  return <ResultPage groupId={groupId} kind="requested" />
}
