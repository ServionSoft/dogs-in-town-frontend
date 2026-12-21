import type { Metadata } from "next"

import { DogsList } from "./_components/dogs-list"

export const metadata: Metadata = { title: "My dogs" }

export default function DogsPage() {
  return <DogsList />
}
