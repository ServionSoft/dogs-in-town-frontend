import type { Metadata } from "next"

import { ClientFilePage } from "./_components/client-file-page"

export const metadata: Metadata = { title: "Client" }

export default async function Page({ params }: PageProps<"/staff/clients/[id]">) {
  const { id } = await params
  return <ClientFilePage clientId={id} />
}
