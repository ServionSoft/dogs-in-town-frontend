import type { Metadata } from "next"

import { ClientsPage } from "./_components/clients-page"

export const metadata: Metadata = { title: "Clients" }

export default function Page() {
  return <ClientsPage />
}
