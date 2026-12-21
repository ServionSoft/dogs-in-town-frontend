import type { Metadata } from "next"

import { ServiceStep } from "./_components/service-step"

export const metadata: Metadata = { title: "Book a visit" }

export default async function BookPage({ searchParams }: PageProps<"/book">) {
  const { category } = await searchParams
  return <ServiceStep initialSlug={typeof category === "string" ? category : null} />
}
