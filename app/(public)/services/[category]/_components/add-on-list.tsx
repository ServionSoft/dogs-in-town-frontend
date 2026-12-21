import { Money } from "@/components/shared/money"
import { Badge } from "@/components/ui/badge"
import { ADD_ON_GROUP_LABELS } from "@/lib/catalogue-display"
import type { AddOn, AddOnGroup } from "@/lib/types"

export function AddOnList({ addOns }: { addOns: AddOn[] }) {
  const groups = Object.entries(
    addOns.reduce<Partial<Record<AddOnGroup, AddOn[]>>>((acc, addOn) => {
      acc[addOn.group] = [...(acc[addOn.group] ?? []), addOn]
      return acc
    }, {})
  ) as [AddOnGroup, AddOn[]][]

  return (
    <div className="flex flex-col gap-4">
      {groups.map(([group, items]) => (
        <div key={group} className="flex flex-col gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">{ADD_ON_GROUP_LABELS[group]}</h3>
          <ul className="flex flex-col divide-y rounded-lg border">
            {items.map((addOn) => (
              <li key={addOn.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="flex flex-wrap items-center gap-2">
                  {addOn.name}
                  {addOn.paymentTiming === "in_store" ? <Badge variant="outline">Paid in store</Badge> : null}
                </span>
                <span className="shrink-0">
                  {addOn.isFromPrice ? <span className="text-muted-foreground">from </span> : null}
                  <Money cents={addOn.priceCents} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
