import { ConstructionIcon } from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"

type PlannedPageProps = {
  title: string
  milestone: string
  description?: string
}

/** Placeholder for routes that exist in navigation but are built in a later milestone. */
export function PlannedPage({ title, milestone, description }: PlannedPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={title} description={description} />
      <EmptyState
        icon={ConstructionIcon}
        title={`Planned for ${milestone}`}
        description="This screen is part of the UI milestone plan and is not built yet."
        className="border border-dashed"
      />
    </div>
  )
}
