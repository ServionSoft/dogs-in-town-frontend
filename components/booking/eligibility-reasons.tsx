import type { DogEligibility } from "@/lib/booking/eligibility"
import { cn } from "@/lib/utils"

export function EligibilityReasons({ eligibility }: { eligibility: DogEligibility }) {
  if (eligibility.reasons.length === 0) return null
  return (
    <ul
      className={cn(
        "flex flex-col gap-0.5 pt-1.5 text-xs",
        eligibility.status === "blocked" ? "text-destructive" : "text-warning-foreground"
      )}
    >
      {eligibility.reasons.map((reason) => (
        <li key={reason}>{reason}</li>
      ))}
    </ul>
  )
}
