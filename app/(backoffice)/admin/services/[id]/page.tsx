import type { Metadata } from "next"

import { ServiceEditorPage } from "./_components/service-editor-page"

export const metadata: Metadata = { title: "Service" }

export default async function Page({ params }: PageProps<"/admin/services/[id]">) {
  const { id } = await params
  return <ServiceEditorPage categoryId={id} />
}
