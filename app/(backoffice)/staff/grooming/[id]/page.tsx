import type { Metadata } from "next"

import { GroomJobPage } from "./_components/groom-job-page"

export const metadata: Metadata = { title: "Groom" }

export default async function Page({ params }: PageProps<"/staff/grooming/[id]">) {
  const { id } = await params
  return <GroomJobPage bookingId={id} />
}
