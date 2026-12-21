import type { Metadata } from "next"

import { PackageCategoriesPage } from "./_components/package-categories-page"

export const metadata: Metadata = { title: "Package categories" }

export default function Page() {
  return <PackageCategoriesPage />
}
