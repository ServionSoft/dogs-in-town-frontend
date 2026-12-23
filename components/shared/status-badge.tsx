import { Badge } from "@/components/ui/badge"
import type { StatusTone } from "@/lib/status"

const TONE_VARIANT = {
  neutral: "secondary",
  info: "info",
  success: "success",
  warning: "warning",
  danger: "destructive",
  muted: "outline",
} as const satisfies Record<StatusTone, string>

type StatusBadgeProps<S extends string> = {
  status: S
  map: Record<S, { label: string; tone: StatusTone }>
  className?: string
}

export function StatusBadge<S extends string>({ status, map, className }: StatusBadgeProps<S>) {
  const meta = map[status] ?? { label: status, tone: "muted" as const }
  return (
    <Badge variant={TONE_VARIANT[meta.tone]} className={className}>
      {meta.label}
    </Badge>
  )
}
