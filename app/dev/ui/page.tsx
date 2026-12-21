"use client"

import { InboxIcon, TrashIcon } from "lucide-react"
import { useState, type ReactNode } from "react"
import { toast } from "sonner"

import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { DataTable, type Column } from "@/components/shared/data-table"
import { DogAvatar } from "@/components/shared/dog-avatar"
import { EmptyState } from "@/components/shared/empty-state"
import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { PriceSummary } from "@/components/shared/price-summary"
import { QueryState } from "@/components/shared/query-state"
import { SiteBadge } from "@/components/shared/site-badge"
import { StatusBadge } from "@/components/shared/status-badge"
import { Stepper } from "@/components/shared/stepper"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ApiError } from "@/lib/api/client"
import { BOOKING_STATUS, MEMBERSHIP_STATUS, PAYMENT_STATUS } from "@/lib/status"
import type { BookingStatus, MembershipStatus, PaymentStatus } from "@/lib/types"

type SampleRow = { id: string; dog: string; service: string; status: BookingStatus; totalCents: number }

const SAMPLE_ROWS: SampleRow[] = [
  { id: "1", dog: "Biscuit", service: "Full groom", status: "confirmed", totalCents: 12500 },
  { id: "2", dog: "Luna", service: "Playcare", status: "checked_in", totalCents: 6500 },
  { id: "3", dog: "Archie", service: "Boarding (2 nights)", status: "requested", totalCents: 24000 },
]

const SAMPLE_COLUMNS: Column<SampleRow>[] = [
  { key: "dog", header: "Dog", cell: (row) => row.dog },
  { key: "service", header: "Service", cell: (row) => row.service },
  { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} map={BOOKING_STATUS} /> },
  { key: "total", header: "Total", className: "text-right", cell: (row) => <Money cents={row.totalCents} /> },
]

const SAMPLE_ERROR = new ApiError("SIMULATED_FAILURE", "The service is temporarily unavailable. Please try again.")

export default function UiGalleryPage() {
  const [page, setPage] = useState(1)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Component gallery"
        description="Shared building blocks used across the client portal and back office."
      />

      <Section title="Buttons">
        {(["default", "secondary", "outline", "ghost", "destructive", "link"] as const).map((variant) => (
          <Button key={variant} variant={variant}>
            {variant}
          </Button>
        ))}
      </Section>

      <Section title="Badges and statuses">
        {(["default", "secondary", "outline", "success", "warning", "info", "destructive"] as const).map(
          (variant) => (
            <Badge key={variant} variant={variant}>
              {variant}
            </Badge>
          )
        )}
        {(Object.keys(BOOKING_STATUS) as BookingStatus[]).map((status) => (
          <StatusBadge key={status} status={status} map={BOOKING_STATUS} />
        ))}
        {(Object.keys(PAYMENT_STATUS) as PaymentStatus[]).map((status) => (
          <StatusBadge key={status} status={status} map={PAYMENT_STATUS} />
        ))}
        {(Object.keys(MEMBERSHIP_STATUS) as MembershipStatus[]).map((status) => (
          <StatusBadge key={status} status={status} map={MEMBERSHIP_STATUS} />
        ))}
      </Section>

      <Section title="Identity">
        <DogAvatar dog={{ name: "Biscuit", photoUrl: null }} />
        <DogAvatar dog={{ name: "Luna Belle", photoUrl: null }} size="lg" />
        <SiteBadge name="Marrickville" />
        <Money cents={6000} whole className="font-semibold" />
      </Section>

      <Section title="Stepper">
        <Stepper steps={["Service", "Site", "Dogs", "Time", "Add-ons", "Payment"]} current={3} />
      </Section>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Price summary</CardTitle>
          </CardHeader>
          <CardContent>
            <PriceSummary
              lines={[
                { label: "Full groom, medium (2 dogs)", cents: 25000 },
                { label: "Teeth brushing", cents: 1500 },
              ]}
              fullPriceCents={26500}
              dueNowCents={7500}
              dueInStoreCents={19000}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Feedback</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => toast.success("Booking confirmed")}>
              Success toast
            </Button>
            <Button variant="outline" onClick={() => toast.error("Card declined")}>
              Error toast
            </Button>
            <ConfirmDialog
              trigger={
                <Button variant="destructive">
                  <TrashIcon data-icon="inline-start" />
                  Cancel booking
                </Button>
              }
              title="Cancel this booking?"
              description="The deposit is non-refundable within 48 hours of the appointment."
              confirmLabel="Cancel booking"
              destructive
              onConfirm={() => new Promise((resolve) => setTimeout(resolve, 800))}
            />
          </CardContent>
        </Card>
      </div>

      <Section title="Data table">
        <div className="w-full">
          <DataTable
            columns={SAMPLE_COLUMNS}
            rows={SAMPLE_ROWS}
            rowKey={(row) => row.id}
            pagination={{ page, pageSize: 3, total: 9, onPageChange: setPage }}
          />
        </div>
      </Section>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Loading</CardTitle>
          </CardHeader>
          <CardContent>
            <QueryState data={undefined} loading error={undefined} onRetry={() => {}}>
              {() => null}
            </QueryState>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
          </CardHeader>
          <CardContent>
            <QueryState
              data={undefined}
              loading={false}
              error={SAMPLE_ERROR}
              onRetry={() => toast.info("Retrying")}
            >
              {() => null}
            </QueryState>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Empty</CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState icon={InboxIcon} title="No bookings yet" description="Your upcoming visits show here." />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-2">{children}</CardContent>
    </Card>
  )
}
