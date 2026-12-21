import { CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"

type StepperProps = {
  steps: string[]
  current: number
  className?: string
}

export function Stepper({ steps, current, className }: StepperProps) {
  return (
    <ol className={cn("flex items-center gap-2 overflow-x-auto text-sm", className)}>
      {steps.map((label, index) => {
        const done = index < current
        const active = index === current
        return (
          <li
            key={label}
            className="flex shrink-0 items-center gap-2"
            aria-current={active ? "step" : undefined}
          >
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full border text-xs font-medium",
                done && "border-primary bg-primary text-primary-foreground",
                active && "border-primary text-primary",
                !done && !active && "text-muted-foreground"
              )}
            >
              {done ? <CheckIcon className="size-3.5" /> : index + 1}
            </span>
            <span className={cn(active ? "font-medium" : "text-muted-foreground", "hidden sm:inline")}>
              {label}
            </span>
            {index < steps.length - 1 ? <span className="h-px w-6 bg-border" aria-hidden /> : null}
          </li>
        )
      })}
    </ol>
  )
}
