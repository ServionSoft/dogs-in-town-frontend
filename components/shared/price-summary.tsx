import { Money } from "@/components/shared/money"
import { Separator } from "@/components/ui/separator"
import type { Cents } from "@/lib/types"

export type PriceLine = { label: string; cents: Cents; detail?: string | null }

type PriceSummaryProps = {
  lines: PriceLine[]
  fullPriceCents: Cents
  dueNowCents: Cents
  dueInStoreCents: Cents
  walletCreditCents?: Cents
}

export function PriceSummary({ lines, fullPriceCents, dueNowCents, dueInStoreCents, walletCreditCents = 0 }: PriceSummaryProps) {
  return (
    <dl className="flex flex-col gap-2 text-sm">
      {lines.map((line, index) => (
        <div key={`${line.label}-${index}`} className="flex justify-between gap-4">
          <dt className="flex flex-col text-muted-foreground">
            {line.label}
            {line.detail ? <span className="text-xs">{line.detail}</span> : null}
          </dt>
          <dd>
            <Money cents={line.cents} />
          </dd>
        </div>
      ))}
      <Separator />
      <div className="flex justify-between gap-4">
        <dt>Total (incl. GST)</dt>
        <dd>
          <Money cents={fullPriceCents} />
        </dd>
      </div>
      {walletCreditCents > 0 ? (
        <div className="flex justify-between gap-4 text-muted-foreground">
          <dt>Wallet credit</dt>
          <dd>
            <Money cents={-walletCreditCents} />
          </dd>
        </div>
      ) : null}
      <div className="flex justify-between gap-4 font-semibold">
        <dt>Pay now</dt>
        <dd>
          <Money cents={dueNowCents} />
        </dd>
      </div>
      {dueInStoreCents > 0 ? (
        <div className="flex justify-between gap-4 text-muted-foreground">
          <dt>Balance due at the shop</dt>
          <dd>
            <Money cents={dueInStoreCents} />
          </dd>
        </div>
      ) : null}
    </dl>
  )
}
