import type { Metadata } from "next"

import { TodayPage } from "./_components/today-page"

export const metadata: Metadata = { title: "Today" }

export default function Page() {
  return <TodayPage />
}
