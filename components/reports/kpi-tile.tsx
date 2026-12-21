import type { ReactNode } from "react"

export function formatDelta(current: number, previous: number | null | undefined, mode: "ratio" | "points" = "ratio") {
  if (previous == null) return null
  if (mode === "points") {
    const points = Math.round((current - previous) * 10) / 10
    return `${points > 0 ? "+" : ""}${points} pts`
  }
  if (previous === 0) return current === 0 ? "0%" : "New"
  const change = Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10
  return `${change > 0 ? "+" : ""}${change}%`
}

export function KpiTile({
  label,
  value,
  previous,
  delta,
}: {
  label: string
  value: string
  previous?: string | null
  delta?: string | null
}) {
  return (
    <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      {previous != null ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Previous {previous}
          {delta ? <span className="ml-2 font-medium text-foreground">{delta}</span> : null}
        </p>
      ) : null}
    </div>
  )
}

export function ReportSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-base font-medium">{title}</h2>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  )
}
