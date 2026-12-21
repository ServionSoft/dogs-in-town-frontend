"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useApi } from "@/hooks/use-api"
import { getBookingDetail } from "@/lib/api/bookings"
import { cancelMyBooking } from "@/lib/api/booking-changes"
import { errorMessage } from "@/lib/api/errors"
import { CHANGE_NOTICE_HOURS, changeDecision } from "@/lib/booking/policy"
import { formatDateTime } from "@/lib/format"

export function CancelPage({ bookingId }: { bookingId: string }) {
  const detail = useApi(`booking-detail:${bookingId}`, () => getBookingDetail(bookingId))
  return (
    <QueryState data={detail.data} loading={detail.loading} error={detail.error} onRetry={detail.reload}>
      {(data) => <CancelForm bookingId={bookingId} detail={data} />}
    </QueryState>
  )
}

function CancelForm({
  bookingId,
  detail,
}: {
  bookingId: string
  detail: Awaited<ReturnType<typeof getBookingDetail>>
}) {
  const router = useRouter()
  const booking = detail.booking
  const decision = changeDecision(booking)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()

  async function confirm() {
    setPending(true)
    setFailure(undefined)
    try {
      await cancelMyBooking(bookingId)
      toast.success("Booking cancelled")
      router.push(`/account/bookings/${bookingId}`)
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Cancel booking"
        description={`${detail.summary.dogName}: ${detail.summary.categoryName} on ${formatDateTime(booking.startAt)}.`}
      />
      <Alert>
        <AlertTitle>Cancellation policy</AlertTitle>
        <AlertDescription>
          <p>Cancel at least {CHANGE_NOTICE_HOURS} hours before the visit.</p>
          {booking.depositCents > 0 ? (
            <p>
              The deposit of <Money cents={booking.depositCents} /> is non-refundable and is not returned.
            </p>
          ) : detail.summary.paidCents > 0 ? (
            <p>
              <Money cents={detail.summary.paidCents} /> has been paid for this visit. Cancelling does not refund it automatically.
            </p>
          ) : (
            <p>Nothing has been charged for this visit.</p>
          )}
        </AlertDescription>
      </Alert>
      {decision.allowed ? (
        <Button variant="destructive" className="self-start" disabled={pending} onClick={confirm}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          Cancel this booking
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">{decision.reason}</p>
      )}
      {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
    </div>
  )
}
