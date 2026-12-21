"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { SlotGrid } from "@/app/(public)/book/time/_components/slot-grid"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { useApi } from "@/hooks/use-api"
import { getAvailability } from "@/lib/api/booking"
import { getBookingDetail } from "@/lib/api/bookings"
import { rescheduleMyBooking } from "@/lib/api/booking-changes"
import { errorMessage } from "@/lib/api/errors"
import { changeDecision } from "@/lib/booking/policy"
import { BOOKING_HORIZON_DAYS } from "@/lib/booking/schedule"
import { addDays, datesInMonth, isoDateToLocal, localToIsoDate } from "@/lib/dates"
import { formatDateLong, formatMoney, todaySydney } from "@/lib/format"
import type { IsoDate } from "@/lib/types"

export function ReschedulePage({ bookingId }: { bookingId: string }) {
  const detail = useApi(`booking-detail:${bookingId}`, () => getBookingDetail(bookingId))
  return (
    <QueryState data={detail.data} loading={detail.loading} error={detail.error} onRetry={detail.reload}>
      {(data) => <RescheduleForm bookingId={bookingId} detail={data} />}
    </QueryState>
  )
}

function RescheduleForm({
  bookingId,
  detail,
}: {
  bookingId: string
  detail: Awaited<ReturnType<typeof getBookingDetail>>
}) {
  const router = useRouter()
  const booking = detail.booking
  const decision = changeDecision(booking)
  const today = todaySydney()
  const [month, setMonth] = useState(() => isoDateToLocal(today))
  const [date, setDate] = useState<IsoDate | null>(null)
  const [startAt, setStartAt] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()
  const query = {
    categoryId: booking.categoryId,
    variantId: booking.variantId,
    siteId: booking.siteId,
    dogCount: booking.attendees,
    ignoreBookingIds: [booking.id],
  }
  const availability = useApi(`reschedule:${booking.id}:${localToIsoDate(month).slice(0, 7)}`, () =>
    getAvailability({ ...query, dates: datesInMonth(month) })
  )
  const days = new Map((availability.data ?? []).map((day) => [day.date, day]))
  const selected = date ? days.get(date) : undefined

  async function confirm() {
    if (!startAt) return
    setPending(true)
    setFailure(undefined)
    try {
      await rescheduleMyBooking(bookingId, startAt)
      toast.success("Booking moved. Your deposit stays with it.")
      router.push(`/account/bookings/${bookingId}`)
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  if (!decision.allowed) return <p className="text-sm text-muted-foreground">{decision.reason}</p>

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Reschedule"
        description={`${detail.summary.dogName}: ${detail.summary.categoryName} is currently ${formatDateLong(booking.startAt)}.${booking.depositCents > 0 ? ` Your deposit of ${formatMoney(booking.depositCents)} stays on this booking.` : ""}`}
      />
      <Card>
        <CardContent className="grid gap-6 md:grid-cols-[auto_1fr]">
          <Calendar
            mode="single"
            selected={date ? isoDateToLocal(date) : undefined}
            onSelect={(next) => {
              setDate(next ? localToIsoDate(next) : null)
              setStartAt(null)
            }}
            month={month}
            onMonthChange={setMonth}
            startMonth={isoDateToLocal(today)}
            endMonth={isoDateToLocal(addDays(today, BOOKING_HORIZON_DAYS))}
            disabled={(day) => {
              const found = days.get(localToIsoDate(day))
              return !found || found.closedReason !== null || !found.slots.some((slot) => slot.available)
            }}
          />
          {selected ? (
            <SlotGrid day={selected} isChosen={(slot) => slot.startAt === startAt} onPick={(slot) => setStartAt(slot.startAt)} />
          ) : (
            <p className="text-sm text-muted-foreground">Choose a day to see available times.</p>
          )}
        </CardContent>
      </Card>
      {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
      <Button className="self-start" disabled={!startAt || pending} onClick={confirm}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        Move booking
      </Button>
    </div>
  )
}
