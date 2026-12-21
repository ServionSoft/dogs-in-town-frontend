import type { Metadata } from "next"

import { StaffDogPage } from "./_components/staff-dog-page"

export const metadata: Metadata = { title: "Dog" }

export default async function Page({ params }: PageProps<"/staff/dogs/[id]">) {
  const { id } = await params
  return <StaffDogPage dogId={id} />
}
