import { Button } from "@/components/ui/button"
import type { DayAvailability, SlotAvailability } from "@/lib/api/booking"
import { formatDateLong, formatTime } from "@/lib/format"

const LOW_AVAILABILITY = 2

type SlotGridProps = {
  day: DayAvailability
  isChosen: (slot: SlotAvailability) => boolean
  onPick: (slot: SlotAvailability) => void
}

export function SlotGrid({ day, isChosen, onPick }: SlotGridProps) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-medium">{formatDateLong(day.date)}</h3>
      {day.closedReason ? (
        <p className="text-sm text-muted-foreground">{day.closedReason}.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {day.slots.map((slot) => {
            const chosen = isChosen(slot)
            return (
              <Button
                key={slot.time}
                variant={chosen ? "default" : "outline"}
                disabled={!slot.available}
                aria-pressed={chosen}
                onClick={() => onPick(slot)}
                className="h-auto flex-col gap-0 py-1.5"
              >
                {formatTime(slot.startAt)}
                <span className="text-xs font-normal opacity-80">
                  {slot.available
                    ? slot.remaining <= LOW_AVAILABILITY
                      ? `${slot.remaining} left`
                      : "Available"
                    : slot.remaining === 0
                      ? "Full"
                      : "Unavailable"}
                </span>
              </Button>
            )
          })}
        </div>
      )}
    </div>
  )
}
