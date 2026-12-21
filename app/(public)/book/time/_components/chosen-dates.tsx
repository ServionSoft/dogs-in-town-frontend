import { XIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { IsoDate, IsoDateTime } from "@/lib/types"
import { formatDate, formatTime } from "@/lib/format"

export type ChosenDate = {
  date: IsoDate
  startAt: IsoDateTime | null
  /** Why this date can't be booked; such dates are listed but left out of the booking. */
  unavailableReason?: string | null
}

type ChosenDatesProps = {
  title: string
  items: ChosenDate[]
  onRemove?: (date: IsoDate) => void
}

export function ChosenDates({ title, items, onRemove }: ChosenDatesProps) {
  if (items.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">{title}</h3>
      <ul className="flex flex-col divide-y rounded-lg border">
        {items.map((item) => (
          <li key={item.date} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className={item.unavailableReason ? "text-muted-foreground line-through" : undefined}>
              {formatDate(item.date)}
              {item.startAt ? `, ${formatTime(item.startAt)}` : null}
            </span>
            {item.unavailableReason ? (
              <Badge variant="warning">{item.unavailableReason}</Badge>
            ) : onRemove ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${formatDate(item.date)}`}
                onClick={() => onRemove(item.date)}
              >
                <XIcon />
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}
