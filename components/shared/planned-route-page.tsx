import { notFound } from "next/navigation"

import { PlannedPage } from "@/components/shared/planned-page"
import { plannedRoute } from "@/lib/planned-routes"

export function PlannedRoutePage({ segments }: { segments: string[] }) {
  const route = plannedRoute(segments)
  if (!route) notFound()
  return <PlannedPage title={route.title} milestone={route.milestone} />
}
