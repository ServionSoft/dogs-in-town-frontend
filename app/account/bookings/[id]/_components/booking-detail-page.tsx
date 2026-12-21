"use client"

import Link from "next/link"

import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useApi } from "@/hooks/use-api"
import { getBookingDetail, type BookingDetail, type BookingSummary } from "@/lib/api/bookings"
import { changeDecision } from "@/lib/booking/policy"
import { formatDateTime, formatMoney, formatPaymentType } from "@/lib/format"
import { BOOKING_STATUS, PAYMENT_STATUS } from "@/lib/status"

export function BookingDetailPage({ bookingId }: { bookingId: string }) {
  const detail = useApi(`booking-detail:${bookingId}`, () => getBookingDetail(bookingId))

  return (
    <QueryState data={detail.data} loading={detail.loading} error={detail.error} onRetry={detail.reload}>
      {(data) => <BookingView detail={data} />}
    </QueryState>
  )
}

function BookingView({ detail }: { detail: BookingDetail }) {
  const { summary, booking } = detail
  const lines = [summary, ...detail.groupBookings]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`${summary.dogName}: ${summary.categoryName}`}
        description={`${formatDateTime(summary.startAt)} · ${summary.siteName} · ${summary.reference}`}
        actions={<StatusBadge status={summary.status} map={BOOKING_STATUS} />}
      />

      <Card>
        <CardHeader>
          <CardTitle>{lines.length > 1 ? "Dogs on this booking" : "This visit"}</CardTitle>
          <CardDescription>{summary.variantName}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <ul className="flex flex-col divide-y">
            {lines.map((line) => (
              <BookingLine key={line.id} line={line} current={line.id === summary.id} />
            ))}
          </ul>
          <Separator />
          <dl className="flex flex-col gap-1.5 text-sm">
            <Row label="Deposit" cents={summary.depositCents} />
            <Row label="Paid" cents={summary.paidCents} />
            <Row label="Balance" cents={summary.outstandingCents} emphasis />
          </dl>
          {booking.addOns.length > 0 || booking.extras.length > 0 ? (
            <>
              <Separator />
              <ul className="flex flex-col gap-1 text-sm">
                {booking.addOns.map((addOn) => (
                  <li key={addOn.addOnId} className="flex justify-between gap-4">
                    <span>
                      {addOn.name}
                      {addOn.paymentTiming === "in_store" ? " · pay at the shop" : ""}
                    </span>
                    <Money cents={addOn.priceCents} />
                  </li>
                ))}
                {booking.extras.map((extra) => (
                  <li key={extra.id} className="flex justify-between gap-4">
                    <span>{extra.label}</span>
                    <Money cents={extra.priceCents} />
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payments</CardTitle>
        </CardHeader>
        <CardContent>
          {detail.payments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payments on this booking yet.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {detail.payments.map((payment) => (
                <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span className="flex flex-col">
                    <span>{formatPaymentType(payment.type)}</span>
                    <span className="text-muted-foreground">{formatDateTime(payment.createdAt)}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <Money cents={payment.amountCents} />
                    <StatusBadge status={payment.status} map={PAYMENT_STATUS} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ChangeActions bookingId={booking.id} status={booking.status} startAt={booking.startAt} />
    </div>
  )
}

function ChangeActions({ bookingId, status, startAt }: { bookingId: string; status: BookingDetail["booking"]["status"]; startAt: string }) {
  const decision = changeDecision({ status, startAt })
  if (!decision.allowed) return <p className="text-sm text-muted-foreground">{decision.reason}</p>
  return (
    <div className="flex flex-wrap gap-2">
      <Button nativeButton={false} render={<Link href={`/account/bookings/${bookingId}/reschedule`} />}>
        Reschedule
      </Button>
      <Button variant="outline" nativeButton={false} render={<Link href={`/account/bookings/${bookingId}/cancel`} />}>
        Cancel booking
      </Button>
    </div>
  )
}

function BookingLine({ line, current }: { line: BookingSummary; current: boolean }) {
  const content = (
    <span className="flex flex-wrap items-center justify-between gap-2 py-2">
      <span className="flex flex-col">
        <span className="font-medium">{line.dogName}</span>
        <span className="text-muted-foreground">
          {line.reference}
          {line.depositCents > 0 ? ` · deposit ${formatMoney(line.depositCents)}` : ""}
        </span>
      </span>
      <span className="flex items-center gap-3">
        <Money cents={line.totalCents} />
        <StatusBadge status={line.status} map={BOOKING_STATUS} />
      </span>
    </span>
  )
  if (current) return <li>{content}</li>
  return (
    <li>
      <Link href={`/account/bookings/${line.id}`} className="block hover:bg-muted/40">
        {content}
      </Link>
    </li>
  )
}

function Row({ label, cents, emphasis }: { label: string; cents: number; emphasis?: boolean }) {
  return (
    <div className={emphasis ? "flex justify-between gap-4 font-semibold" : "flex justify-between gap-4"}>
      <dt>{label}</dt>
      <dd>
        <Money cents={cents} />
      </dd>
    </div>
  )
}
