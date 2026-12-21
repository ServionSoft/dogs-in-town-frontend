import type { Metadata } from "next"

import { DogDetail } from "./_components/dog-detail"

export const metadata: Metadata = { title: "Dog" }

export default async function DogPage({ params }: PageProps<"/account/dogs/[id]">) {
  const { id } = await params
  return <DogDetail dogId={id} />
}
