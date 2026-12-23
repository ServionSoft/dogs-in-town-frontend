"use client"

import { CalendarPlusIcon, CircleCheckIcon, HourglassIcon, SearchXIcon } from "lucide-react"
import Link from "next/link"
import { useEffect } from "react"

import { EmptyState } from "@/components/shared/empty-state"
import { Money } from "@/components/shared/money"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useApi } from "@/hooks/use-api"
import { useBookingDraft } from "@/hooks/use-booking-draft"
import { getBookingResult, type BookingResult } from "@/lib/api/bookings"
import { formatDateTime } from "@/lib/format"
import { downloadIcs } from "@/lib/ics"
import { BOOKING_STATUS } from "@/lib/status"

type BookingResultViewProps = { groupId: string; kind: "confirmed" | "requested" }

export function BookingResultView({ groupId, kind }: BookingResultViewProps) {
  const { reset } = useBookingDraft()
  const result = useApi(`booking-result:${groupId}`, () => getBookingResult(groupId))

  useEffect(() => {
    reset()
  }, [reset])

  if (result.error?.code === "NOT_FOUND") {
    return (
      <EmptyState
        icon={SearchXIcon}
        title="We couldn't find this booking"
        description="This booking is stored on the server. If the link is old, open it from your account bookings."
        action={
          <Button render={<Link href="/book" />} nativeButton={false}>
            Make a booking
          </Button>
        }
      />
    )
  }

  return (
    <QueryState data={result.data} loading={result.loading} error={result.error} onRetry={result.reload}>
      {(data) => <ResultDetails result={data} kind={kind} />}
    </QueryState>
  )
}

function ResultDetails({ result, kind }: { result: BookingResult; kind: BookingResultViewProps["kind"] }) {
  const requested = kind === "requested"
  const Icon = requested ? HourglassIcon : CircleCheckIcon

  function addToCalendar() {
    downloadIcs(
      `dogs-in-town-${result.bookings[0]?.reference ?? result.groupId}.ics`,
      result.bookings.map((booking) => ({
        uid: `${booking.id}@dogsintown`,
        title: `${booking.dogName}: ${result.categoryName}${requested ? " (requested)" : ""}`,
        startAt: booking.startAt,
        endAt: booking.endAt,
        location: `Dogs in Town ${result.siteName}, ${result.siteAddress}`,
        description: `Reference ${booking.reference}`,
      }))
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <Icon className={requested ? "size-10 text-warning" : "size-10 text-success"} />
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {requested ? "Request sent" : "You're booked"}
        </h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          {requested
            ? "Our team will review your request and email you once it's confirmed, usually within one business day."
            : "We've emailed your confirmation. See you soon!"}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{result.categoryName}</CardTitle>
          <CardDescription>
            {result.siteName} · {result.siteAddress}
            {result.isRecurring ? " · Repeats weekly" : null}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ul className="flex flex-col divide-y">
            {result.bookings.map((booking) => (
              <li key={booking.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span className="flex flex-col">
                  <span className="font-medium">{booking.dogName}</span>
                  <span className="text-muted-foreground">
                    {formatDateTime(booking.startAt)} · {booking.reference}
                  </span>
                </span>
                <StatusBadge status={booking.status} map={BOOKING_STATUS} />
              </li>
            ))}
          </ul>
          <Separator />
          <dl className="flex flex-col gap-1.5 text-sm">
            <div className="flex justify-between">
              <dt>Paid now</dt>
              <dd>
                <Money cents={result.paidNowCents} />
              </dd>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <dt>Balance due at the shop</dt>
              <dd>
                <Money cents={result.dueInStoreCents} />
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button variant="outline" onClick={addToCalendar}>
          <CalendarPlusIcon data-icon="inline-start" />
          Add to calendar
        </Button>
        <Button variant="outline" render={<Link href="/account/bookings" />} nativeButton={false}>
          View my bookings
        </Button>
        <Button render={<Link href="/book" />} nativeButton={false}>
          Book something else
        </Button>
      </div>
    </div>
  )
}
