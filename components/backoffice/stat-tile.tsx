import type { LucideIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

type Tone = "default" | "attention" | "good"

const TONE_ICON: Record<Tone, string> = {
  default: "bg-secondary text-secondary-foreground",
  attention: "bg-destructive/10 text-destructive",
  good: "bg-accent text-accent-foreground",
}

type StatTileProps = {
  href: string
  icon: LucideIcon
  label: string
  /** Undefined while loading. */
  value: ReactNode | undefined
  hint?: ReactNode
  tone?: Tone
}

export function StatTile({ href, icon: Icon, label, value, hint, tone = "default" }: StatTileProps) {
  return (
    <Link
      href={href}
      className="group flex items-start gap-4 rounded-xl bg-card p-4 ring-1 ring-foreground/10 transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", TONE_ICON[tone])}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm text-muted-foreground">{label}</span>
        {value === undefined ? (
          <Skeleton className="h-7 w-16" />
        ) : (
          <span className="font-heading text-2xl font-semibold tabular-nums">{value}</span>
        )}
        {hint ? <span className="text-xs text-muted-foreground group-hover:text-foreground">{hint}</span> : null}
      </span>
    </Link>
  )
}
