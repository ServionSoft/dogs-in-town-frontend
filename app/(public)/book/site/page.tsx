import type { Metadata } from "next"

import { SiteStep } from "./_components/site-step"

export const metadata: Metadata = { title: "Book: choose a location" }

export default function BookSitePage() {
  return <SiteStep />
}
