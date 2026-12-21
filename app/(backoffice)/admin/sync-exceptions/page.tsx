import type { Metadata } from "next"

import { SyncExceptionsPage } from "./_components/sync-exceptions-page"

export const metadata: Metadata = { title: "Sync exceptions" }

export default function Page() {
  return <SyncExceptionsPage />
}
