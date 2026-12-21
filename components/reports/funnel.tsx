export function FunnelChart({ steps }: { steps: { label: string; count: number; previousCount: number | null }[] }) {
  const max = Math.max(1, ...steps.flatMap((step) => [step.count, step.previousCount ?? 0]))
  return (
    <div className="flex flex-col gap-4">
      {steps.map((step) => (
        <div key={step.label} className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium">{step.label}</span>
            <span>
              {step.count}
              {step.previousCount != null ? <span className="text-muted-foreground"> · previous {step.previousCount}</span> : null}
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-muted">
            <div className="h-3 rounded-full bg-chart-1" style={{ width: `${(step.count / max) * 100}%` }} />
          </div>
          {step.previousCount != null ? (
            <div className="h-3 overflow-hidden rounded-full bg-muted">
              <div className="h-3 rounded-full bg-chart-2" style={{ width: `${(step.previousCount / max) * 100}%` }} />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  )
}
