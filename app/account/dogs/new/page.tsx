import type { Metadata } from "next"

import { NewDogPage } from "./_components/new-dog-page"

export const metadata: Metadata = { title: "Add a dog" }

export default function Page() {
  return <NewDogPage />
}
