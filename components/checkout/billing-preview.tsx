import { Money } from "@/components/shared/money"
import { Separator } from "@/components/ui/separator"
import { formatDate } from "@/lib/format"
import type { BillingCharge } from "@/lib/purchases/rules"

type BillingPreviewProps = {
  dueTodayCents: number
  upcoming: BillingCharge[]
}

/** Keeps the one-off setup fee visibly separate from the recurring weekly charge. */
export function BillingPreview({ dueTodayCents, upcoming }: BillingPreviewProps) {
  return (
    <dl className="flex flex-col gap-2 text-sm">
      <div className="flex justify-between gap-4 font-medium">
        <dt>Today: setup fee</dt>
        <dd>
          <Money cents={dueTodayCents} />
        </dd>
      </div>
      <Separator />
      {upcoming.map((charge, index) => (
        <div key={charge.date} className="flex justify-between gap-4 text-muted-foreground">
          <dt>
            {formatDate(charge.date)}: {index === 0 ? "first weekly charge" : "weekly charge"}
          </dt>
          <dd>
            <Money cents={charge.cents} />
          </dd>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">Then weekly until you cancel. No lock-in contract.</p>
    </dl>
  )
}
