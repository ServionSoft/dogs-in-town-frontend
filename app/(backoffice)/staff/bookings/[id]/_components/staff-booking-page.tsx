"use client"

import { useState } from "react"
import { toast } from "sonner"

import { SourceBadge } from "@/app/(backoffice)/staff/_components/staff-booking-table"
import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApi } from "@/hooks/use-api"
import { useSession } from "@/hooks/use-session"
import { errorMessage } from "@/lib/api/errors"
import { addStaffExtra, advanceStaffBooking, confirmStaffBooking, declineStaffBooking } from "@/lib/api/staff-bookings"
import { getStaffBooking } from "@/lib/api/staff-booking-detail"
import { sendStaffPaymentLink } from "@/lib/api/staff-charges"
import { formatDateTime, formatMoney, formatPaymentType } from "@/lib/format"
import { can, type Capability } from "@/lib/permissions"
import { BOOKING_STATUS, PAYMENT_STATUS } from "@/lib/status"
import type { BookingStatus } from "@/lib/types"

import { ChargeDialog } from "./charge-dialog"

const STEP_LABEL: Partial<Record<BookingStatus, string>> = {
  checked_in: "Check in",
  ready_for_pickup: "Ready for pickup",
  completed: "Check out",
}

const BRANDS = { visa: "Visa", mastercard: "Mastercard", amex: "Amex" } as const

export function StaffBookingPage({ bookingId }: { bookingId: string }) {
  const { session } = useSession()
  const booking = useApi(`staff-booking:${bookingId}:${session?.activeSiteId ?? ""}`, () => getStaffBooking(bookingId))
  const [pending, setPending] = useState(false)
  const [extraId, setExtraId] = useState<string | null>(null)
  const [charging, setCharging] = useState(false)
  const [linkPath, setLinkPath] = useState<string>()
  const allow = (capability: Capability) => can(session?.role, capability)

  async function run(action: () => Promise<string | void>, message?: string) {
    setPending(true)
    try {
      const result = await action()
      toast.success(typeof result === "string" ? result : (message ?? "Updated"))
      booking.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <QueryState data={booking.data} loading={booking.loading} error={booking.error} onRetry={booking.reload}>
      {(detail) => (
        <div className="flex flex-col gap-6">
          <PageHeader
            title={detail.reference}
            description={
              <span className="flex flex-wrap items-center gap-2">
                {detail.categoryName} · {formatDateTime(detail.startAt)}
                <StatusBadge status={detail.status} map={BOOKING_STATUS} />
                <SourceBadge source={detail.source} />
                {detail.extraChargeFlagged ? <Badge variant="warning">Extra charge flagged</Badge> : null}
              </span>
            }
          />
          <div className="flex flex-wrap gap-2">
            {detail.status === "requested" && allow("bookings.confirm") ? (
              <>
                <Button
                  disabled={pending}
                  onClick={() =>
                    void run(async () => {
                      const result = await confirmStaffBooking(detail.id)
                      return result.emailStatus === "accepted" ? "Confirmed. Client emailed." : "Confirmed. In-app notice recorded; email was not sent."
                    })
                  }
                >
                  Confirm
                </Button>
                <Button
                  variant="outline"
                  disabled={pending}
                  onClick={() =>
                    void run(async () => {
                      const result = await declineStaffBooking(detail.id)
                      return result.walletRestoredCents ? "Request declined. Wallet credit was restored." : "Request declined. No card payment had been taken."
                    })
                  }
                >
                  Decline
                </Button>
              </>
            ) : null}
            {detail.nextStatus && allow("bookings.check_in") ? (
              <Button disabled={pending} onClick={() => void run(async () => {
                await advanceStaffBooking(detail.id)
              }, STEP_LABEL[detail.nextStatus!] ?? "Updated")}>
                {STEP_LABEL[detail.nextStatus]}
              </Button>
            ) : null}
            {detail.outstandingCents > 0 && allow("payments.charge_balance") ? (
              <>
                <Button variant="outline" onClick={() => setCharging(true)}>
                  Charge <Money cents={detail.outstandingCents} />
                </Button>
                <Button
                  variant="ghost"
                  disabled={pending}
                  onClick={() =>
                    void run(async () => {
                      const result = await sendStaffPaymentLink(detail.id)
                      setLinkPath(result.path)
                      return result.emailStatus === "accepted" ? "Payment link emailed to the client." : "Payment link recorded. Email was not sent."
                    })
                  }
                >
                  Send payment link
                </Button>
              </>
            ) : null}
          </div>
          {linkPath ? (
            <p className="text-sm">
              Payment link: <span className="font-medium">{linkPath}</span>
            </p>
          ) : null}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{detail.dog?.name ?? detail.attendeesLabel}</CardTitle>
                <CardDescription>
                  {detail.client.name} · {detail.client.phone}
                  <br />
                  {detail.client.email}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 text-sm">
                {detail.dog?.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- blob: preview URLs can't go through next/image
                  <img src={detail.dog.photoUrl} alt="" className="size-16 rounded-lg object-cover" />
                ) : null}
                {detail.dog ? (
                  <p>
                    {detail.dog.breed} · {detail.dog.weightKg} kg
                    {detail.dog.weightBand ? ` · ${detail.dog.weightBand}` : ""}
                  </p>
                ) : null}
                {detail.dog?.haircutNotes ? <p>{detail.dog.haircutNotes}</p> : null}
                {detail.haircutPhotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- blob: preview URLs can't go through next/image
                  <img src={detail.haircutPhotoUrl} alt={detail.haircutPhotoName ?? "Haircut photo"} className="h-28 rounded-lg object-cover" />
                ) : null}
                {detail.dog && detail.dog.flags.length > 0 ? (
                  <span className="flex flex-wrap gap-1">
                    {detail.dog.flags.map((flag) => (
                      <Badge key={flag.label} variant="outline">
                        {flag.label}
                      </Badge>
                    ))}
                  </span>
                ) : null}
                <p className="text-muted-foreground">{detail.variantName}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Form answers</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-sm">
                {detail.answers.length === 0 ? <p className="text-muted-foreground">No form answers.</p> : null}
                {detail.answers.map((answer) => (
                  <p key={answer.label}>
                    <span className="text-muted-foreground">{answer.label}: </span>
                    {answer.value}
                  </p>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Balance</CardTitle>
                <CardDescription>
                  {detail.card ? `${BRANDS[detail.card.brand]} ending ${detail.card.last4}` : "No card on file"}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-sm">
                {detail.lines.map((line) => (
                  <p key={line.label} className="flex justify-between gap-4">
                    <span>{line.label}</span>
                    <Money cents={line.cents} />
                  </p>
                ))}
                <p className="flex justify-between gap-4 border-t pt-2">
                  <span>Paid</span>
                  <Money cents={detail.paidCents} />
                </p>
                <p className="flex justify-between gap-4 font-medium">
                  <span>Outstanding</span>
                  <Money cents={detail.outstandingCents} />
                </p>
                {detail.extraOptions.length > 0 && allow("bookings.add_extras") ? (
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <Select
                      items={detail.extraOptions.map((option) => ({
                        value: option.id,
                        label: `${option.label}${option.fromPrice ? " from" : ""} ${formatMoney(option.priceCents)}`,
                      }))}
                      value={extraId}
                      onValueChange={setExtraId}
                    >
                      <SelectTrigger aria-label="Extra">
                        <SelectValue placeholder="Add an extra" />
                      </SelectTrigger>
                      <SelectContent>
                        {detail.extraOptions.map((option) => (
                          <SelectItem key={option.id} value={option.id}>
                            {option.label}
                            {option.fromPrice ? " from" : ""} <Money cents={option.priceCents} />
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending || !extraId}
                      onClick={() =>
                        extraId
                          ? void run(async () => {
                              await addStaffExtra(detail.id, extraId)
                            }, "Extra added to the balance")
                          : undefined
                      }
                    >
                      Add
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Payments</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 text-sm">
                {detail.payments.length === 0 ? <p className="text-muted-foreground">No payments yet.</p> : null}
                {detail.payments.map((payment) => (
                  <div key={payment.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <StatusBadge status={payment.status} map={PAYMENT_STATUS} />
                      {formatPaymentType(payment.type)}
                      {payment.note ? <span className="text-muted-foreground"> · {payment.note}</span> : null}
                    </span>
                    <Money cents={payment.amountCents} />
                    {payment.failureReason ? <span className="w-full text-destructive">{payment.failureReason}</span> : null}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
          <ChargeDialog
            open={charging}
            bookingId={detail.id}
            amountCents={detail.outstandingCents}
            savedCards={detail.savedCards}
            onOpenChange={(open) => {
              setCharging(open)
              if (!open) booking.reload()
            }}
            onCharged={booking.reload}
          />
        </div>
      )}
    </QueryState>
  )
}
