type PlannedRoute = { title: string; milestone: string }

/**
 * Routes from the UI milestone plan that are not built yet. Catch-all pages
 * render a placeholder for these; delete an entry when its real page lands.
 * Segments starting with ":" match any value.
 */
const PLANNED_ROUTES: Record<string, PlannedRoute> = {}

function matches(pattern: string, segments: string[]) {
  const parts = pattern.split("/").slice(1)
  return (
    parts.length === segments.length &&
    parts.every((part, index) => part.startsWith(":") || part === segments[index])
  )
}

export function plannedRoute(segments: string[]) {
  const pattern = Object.keys(PLANNED_ROUTES).find((candidate) => matches(candidate, segments))
  return pattern ? PLANNED_ROUTES[pattern] : null
}
