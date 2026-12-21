import { cn } from "@/lib/utils"
import { formatMoney } from "@/lib/format"
import type { Cents } from "@/lib/types"

type MoneyProps = {
  cents: Cents
  whole?: boolean
  className?: string
}

export function Money({ cents, whole, className }: MoneyProps) {
  return <span className={cn("tabular-nums", className)}>{formatMoney(cents, { whole })}</span>
}
