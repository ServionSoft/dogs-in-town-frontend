"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { useApi } from "@/hooks/use-api"
import { errorMessage } from "@/lib/api/errors"
import { startLoginOnBehalf } from "@/lib/api/auth"
import { getStaffClient, setClientActive } from "@/lib/api/staff-clients"
import { formatDate } from "@/lib/format"
import { BOOKING_STATUS, INTRO_STATUS, MEMBERSHIP_STATUS, PASS_STATUS } from "@/lib/status"
import type { BookingStatus, IntroStatus, MembershipStatus, PassStatus } from "@/lib/types"

const BRANDS: Record<string, string> = { visa: "Visa", mastercard: "Mastercard", amex: "Amex" }

export function ClientFilePage({ clientId }: { clientId: string }) {
  const file = useApi(`staff-client:${clientId}`, () => getStaffClient(clientId))
  return (
    <QueryState data={file.data} loading={file.loading} error={file.error} onRetry={file.reload}>
      {(client) => <File client={client} onChanged={file.reload} />}
    </QueryState>
  )
}

function File({ client, onChanged }: { client: Awaited<ReturnType<typeof getStaffClient>>; onChanged: () => void }) {
  const router = useRouter()
  const [reason, setReason] = useState("")
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()
  const [statusPending, setStatusPending] = useState(false)

  async function startBehalf() {
    setPending(true)
    setFailure(undefined)
    try {
      await startLoginOnBehalf(client.id, reason)
      router.push("/account")
    } catch (error) {
      setFailure(errorMessage(error))
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={client.name}
        description={`${client.homeSiteName} · ${client.phone} · ${client.email} · ${client.active ? "Active" : "Deactivated"}`}
      />
      {client.canImpersonate ? (
        <Button
          variant={client.active ? "destructive" : "outline"}
          className="self-start"
          disabled={statusPending}
          onClick={() => {
            setStatusPending(true)
            void setClientActive(client.id, !client.active)
              .then(() => onChanged())
              .catch((error) => setFailure(errorMessage(error)))
              .finally(() => setStatusPending(false))
          }}
        >
          {client.active ? "Deactivate account" : "Reactivate account"}
        </Button>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Dogs</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            {client.dogs.map((dog) => (
              <p key={dog.id} className="flex flex-wrap items-center gap-2">
                <Link href={`/staff/dogs/${dog.id}`} className="font-medium underline">
                  {dog.name}
                </Link>
                <span className="text-muted-foreground">{dog.breed}</span>
                <StatusBadge status={dog.introStatus as IntroStatus} map={INTRO_STATUS} />
                {dog.flags.map((flag) => (
                  <Badge key={flag} variant="outline">
                    {flag}
                  </Badge>
                ))}
              </p>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <p>{client.address}</p>
            <p className="mt-2">{client.notes || "No notes."}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Bookings</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {client.bookings.map((booking) => (
              <p key={booking.id} className="flex flex-wrap items-center gap-2">
                <Link href={`/staff/bookings/${booking.id}`} className="underline">
                  {booking.reference}
                </Link>
                {formatDate(booking.startAt)} · {booking.categoryName}
                <StatusBadge status={booking.status as BookingStatus} map={BOOKING_STATUS} />
              </p>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Passes, membership and wallet</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <p>
              Wallet <Money cents={client.walletBalanceCents} />
            </p>
            {client.cards.map((card) => (
              <p key={card.last4}>
                {BRANDS[card.brand] ?? card.brand} ending {card.last4}
              </p>
            ))}
            {client.cards.length === 0 ? <p className="text-muted-foreground">No card on file.</p> : null}
            {client.passes.map((pass) => (
              <p key={pass.id} className="flex flex-wrap items-center gap-2">
                {pass.name} · {pass.visitsLeft} left
                <StatusBadge status={pass.status as PassStatus} map={PASS_STATUS} />
              </p>
            ))}
            {client.memberships.map((membership) => (
              <p key={membership.id} className="flex flex-wrap items-center gap-2">
                {membership.name}
                <StatusBadge status={membership.status as MembershipStatus} map={MEMBERSHIP_STATUS} />
              </p>
            ))}
          </CardContent>
        </Card>
      </div>
      {client.canImpersonate ? (
        <Card>
          <CardHeader>
            <CardTitle>Login on behalf</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Why are you opening this account?"
              rows={3}
            />
            {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
            <Button className="self-start" disabled={pending || reason.trim().length < 8} onClick={() => void startBehalf()}>
              Open their account
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
