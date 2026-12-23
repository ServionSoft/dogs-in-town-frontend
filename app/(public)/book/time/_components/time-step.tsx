"use client"

import { useState } from "react"

import { CountSelect } from "@/components/booking/count-select"
import { WizardActions } from "@/components/booking/wizard-actions"
import { WizardShell } from "@/components/booking/wizard-shell"
import { QueryState } from "@/components/shared/query-state"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useApi } from "@/hooks/use-api"
import { useBookingDraft } from "@/hooks/use-booking-draft"
import { getAvailability, type SlotAvailability } from "@/lib/api/booking"
import type { AddOnOption } from "@/lib/api/booking-context"
import { getCategoryById } from "@/lib/api/catalogue"
import { getAddOnOptions } from "@/lib/api/checkout"
import { isDateUnavailable } from "@/lib/booking/availability"
import { isBoarding, partySize, withBooking, type BookingDraft, type DraftSlot } from "@/lib/booking/draft"
import {
  allowsMultipleDates,
  allowsWeeklyRepeat,
  BOOKING_HORIZON_DAYS,
  MAX_BOARDING_NIGHTS,
  MAX_DATES_PER_BOOKING,
  MAX_RECURRING_WEEKS,
} from "@/lib/booking/schedule"
import { addDays, datesInMonth, isoDateToLocal, localToIsoDate } from "@/lib/dates"
import { formatDateLong, todaySydney } from "@/lib/format"
import type { Id, IsoDate, ServiceCategory } from "@/lib/types"

import { AddOnPicker } from "./add-on-picker"
import { ChosenDates } from "./chosen-dates"
import { SlotGrid } from "./slot-grid"

type Mode = "single" | "multiple" | "weekly"

type Schedule = { slots: DraftSlot[]; nights: number; recurringWeeks: number | null }

const DEFAULT_WEEKS = 4
const MIN_WEEKS = 2

export function TimeStep() {
  return (
    <WizardShell step="time" title="Booking" description="Pick a date and time, then any extras. Times are Sydney time.">
      <TimeContent />
    </WizardShell>
  )
}

function TimeContent() {
  const { draft, update } = useBookingDraft()
  const categoryId = draft.categoryId ?? ""
  const category = useApi(`category-id:${categoryId}`, () => getCategoryById(categoryId))
  const addOns = useApi(`add-ons:${categoryId}:${draft.variantId}:${draft.siteId}`, () => getAddOnOptions(draft))

  return (
    <QueryState data={category.data} loading={category.loading} error={category.error} onRetry={category.reload}>
      {({ category: service }) => (
        <QueryState data={addOns.data} loading={addOns.loading} error={addOns.error} onRetry={addOns.reload}>
          {(options) => (
            <TimePicker
              category={service}
              addOns={options}
              draft={draft}
              onConfirm={(booking) => update((current) => withBooking(current, booking))}
            />
          )}
        </QueryState>
      )}
    </QueryState>
  )
}

type TimePickerProps = {
  category: ServiceCategory
  addOns: AddOnOption[]
  draft: BookingDraft
  onConfirm: (booking: Schedule & { addOnIds: Id[] }) => void
}

function TimePicker({ category, addOns, draft, onConfirm }: TimePickerProps) {
  const today = todaySydney()
  const boarding = isBoarding(category)
  const [addOnIds, setAddOnIds] = useState<Id[]>(() =>
    draft.addOnIds.filter((id) => addOns.some((option) => option.id === id && !option.unavailableReason))
  )
  const [mode, setMode] = useState<Mode>(
    draft.recurringWeeks ? "weekly" : draft.slots.length > 1 ? "multiple" : "single"
  )
  const [slots, setSlots] = useState<DraftSlot[]>(draft.slots)
  const [selectedDate, setSelectedDate] = useState<IsoDate | null>(draft.slots[0]?.date ?? null)
  const [month, setMonth] = useState(() => isoDateToLocal(draft.slots[0]?.date ?? today))
  const [weeks, setWeeks] = useState(draft.recurringWeeks ?? DEFAULT_WEEKS)
  const [nights, setNights] = useState(draft.nights || 1)

  const query = {
    categoryId: category.id,
    variantId: draft.variantId,
    siteId: draft.siteId ?? "",
    dogCount: partySize(draft, category.variants.find((variant) => variant.id === draft.variantId) ?? null),
  }
  const queryKey = JSON.stringify(query)
  const monthAvailability = useApi(`availability:${queryKey}:${localToIsoDate(month).slice(0, 7)}`, () =>
    getAvailability({ ...query, dates: datesInMonth(month) })
  )
  const days = new Map((monthAvailability.data ?? []).map((day) => [day.date, day]))
  const selectedDay = selectedDate ? days.get(selectedDate) : undefined

  const firstSlot = slots[0]
  const seriesDates =
    mode === "weekly" && firstSlot ? Array.from({ length: weeks }, (_, week) => addDays(firstSlot.date, week * 7)) : []
  const series = useApi(seriesDates.length > 0 ? `series:${queryKey}:${firstSlot?.startAt}:${weeks}` : null, () =>
    getAvailability({ ...query, dates: seriesDates })
  )
  const seriesItems = (series.data ?? []).map((day) => {
    const slot = day.slots.find((candidate) => candidate.time === firstSlot?.time)
    const unavailableReason = day.closedReason ?? (slot?.available ? null : "Full")
    return { date: day.date, startAt: slot?.startAt ?? null, time: slot?.time ?? null, unavailableReason }
  })
  const bookedSlots: DraftSlot[] =
    mode === "weekly"
      ? seriesItems.flatMap((item) =>
          item.unavailableReason || !item.startAt || !item.time
            ? []
            : [{ date: item.date, time: item.time, startAt: item.startAt }]
        )
      : slots

  function pick(slot: SlotAvailability, date: IsoDate) {
    const picked: DraftSlot = { date, time: slot.time, startAt: slot.startAt }
    if (mode !== "multiple") {
      setSlots([picked])
      return
    }
    setSlots((current) => {
      if (current.some((existing) => existing.startAt === slot.startAt)) {
        return current.filter((existing) => existing.startAt !== slot.startAt)
      }
      const otherDays = current.filter((existing) => existing.date !== date)
      if (otherDays.length >= MAX_DATES_PER_BOOKING) return current
      return [...otherDays, picked].sort((a, b) => a.startAt.localeCompare(b.startAt))
    })
  }

  function changeMode(next: Mode) {
    setMode(next)
    setSlots((current) => current.slice(0, 1))
  }

  function isUnavailable(date: Date) {
    const iso = localToIsoDate(date)
    if (iso < today) return true
    return isDateUnavailable(days.get(iso))
  }

  const closedReason = [...days.values()].find((day) => day.closedReason)?.closedReason ?? null

  const modes: { value: Mode; label: string }[] = [
    { value: "single", label: "One date" },
    ...(allowsMultipleDates(category) ? [{ value: "multiple" as const, label: "Several dates" }] : []),
    ...(allowsWeeklyRepeat(category) ? [{ value: "weekly" as const, label: "Every week" }] : []),
  ]

  return (
    <>
      {modes.length > 1 ? (
        <Tabs value={mode} onValueChange={(value) => changeMode(value as Mode)}>
          <TabsList>
            {modes.map((option) => (
              <TabsTrigger key={option.value} value={option.value}>
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ) : null}

      <Card>
        <CardContent className="grid gap-6 md:grid-cols-[auto_1fr]">
          <div className="flex flex-col gap-2">
            <Calendar
              mode="single"
              selected={selectedDate ? isoDateToLocal(selectedDate) : undefined}
              onSelect={(date) => setSelectedDate(date ? localToIsoDate(date) : null)}
              month={month}
              onMonthChange={setMonth}
              startMonth={isoDateToLocal(today)}
              endMonth={isoDateToLocal(addDays(today, BOOKING_HORIZON_DAYS))}
              disabled={isUnavailable}
              modifiers={{ chosen: slots.map((slot) => isoDateToLocal(slot.date)) }}
              modifiersClassNames={{ chosen: "font-semibold underline underline-offset-4" }}
            />
            {monthAvailability.loading ? (
              <p className="text-xs text-muted-foreground">Checking availability…</p>
            ) : monthAvailability.error ? (
              <p className="text-xs text-destructive">{monthAvailability.error.message}</p>
            ) : closedReason && !selectedDay ? (
              <p className="text-xs text-muted-foreground">{closedReason}.</p>
            ) : null}
          </div>
          {selectedDay ? (
            <SlotGrid
              day={selectedDay}
              isChosen={(slot) => slots.some((existing) => existing.startAt === slot.startAt)}
              onPick={(slot) => pick(slot, selectedDay.date)}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Choose a day to see available times.</p>
          )}
        </CardContent>
      </Card>

      {boarding ? (
        <div className="flex flex-col gap-2">
          <CountSelect
            id="nights"
            label="Nights"
            value={nights}
            min={1}
            max={MAX_BOARDING_NIGHTS}
            unit={(count) => (count === 1 ? "night" : "nights")}
            onChange={setNights}
          />
          {firstSlot ? (
            <p className="text-sm text-muted-foreground">
              Check out on {formatDateLong(addDays(firstSlot.date, nights))}.
            </p>
          ) : null}
        </div>
      ) : null}

      {mode === "multiple" ? (
        <ChosenDates
          title={`Chosen dates (${slots.length} of up to ${MAX_DATES_PER_BOOKING})`}
          items={slots}
          onRemove={(date) => setSlots((current) => current.filter((slot) => slot.date !== date))}
        />
      ) : null}

      {mode === "weekly" ? (
        <div className="flex flex-col gap-4">
          <CountSelect
            id="weeks"
            label="Repeat for"
            value={weeks}
            min={MIN_WEEKS}
            max={MAX_RECURRING_WEEKS}
            unit={() => "weeks"}
            onChange={setWeeks}
          />
          {firstSlot ? (
            series.loading ? (
              <p className="text-sm text-muted-foreground">Checking each week…</p>
            ) : series.error ? (
              <p className="text-sm text-destructive">{series.error.message}</p>
            ) : (
              <ChosenDates
                title={`Weekly visits · ${bookedSlots.length} booked, ${seriesItems.filter((item) => item.unavailableReason).length} skipped`}
                items={seriesItems}
              />
            )
          ) : (
            <p className="text-sm text-muted-foreground">Choose the first visit; the same time repeats each week.</p>
          )}
        </div>
      ) : null}

      <AddOnPicker options={addOns} selected={addOnIds} onChange={setAddOnIds} />

      <WizardActions
        step="time"
        canContinue={bookedSlots.length > 0 && !(mode === "weekly" && series.loading)}
        onContinue={() =>
          onConfirm({
            slots: bookedSlots,
            nights: boarding ? nights : 0,
            recurringWeeks: mode === "weekly" ? weeks : null,
            addOnIds,
          })
        }
        hint={
          mode === "weekly" && seriesItems.some((item) => item.unavailableReason)
            ? "Skipped weeks stay in the list above and are not booked."
            : null
        }
      />
    </>
  )
}
