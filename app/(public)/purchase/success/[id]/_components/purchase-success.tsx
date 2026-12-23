"use client"

import { CircleCheckIcon, PrinterIcon, SearchXIcon } from "lucide-react"
import Link from "next/link"

import { PageContainer } from "@/components/layout/page-container"
import { EmptyState } from "@/components/shared/empty-state"
import { Money } from "@/components/shared/money"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useApi } from "@/hooks/use-api"
import { getPurchaseReceipt, type PurchaseReceipt } from "@/lib/api/purchase-checkout"
import { formatDateTime } from "@/lib/format"
import type { PurchaseKind } from "@/lib/types"

const NEXT_STEPS: Record<PurchaseKind, { label: string; href: string }> = {
  package: { label: "Book a visit", href: "/book" },
  membership: { label: "Book a visit", href: "/book" },
  gift_card: { label: "Buy another gift card", href: "/gift-cards" },
}

export function PurchaseSuccess({ purchaseId }: { purchaseId: string }) {
  const receipt = useApi(`purchase-receipt:${purchaseId}`, () => getPurchaseReceipt(purchaseId))

  return (
    <PageContainer className="max-w-2xl">
      {receipt.error?.code === "NOT_FOUND" ? (
        <EmptyState
          icon={SearchXIcon}
          title="We couldn't find this purchase"
          description="Online purchases stay pending until Stripe is connected, so a receipt appears only after a real payment."
          action={
            <Button render={<Link href="/packages" />} nativeButton={false}>
              See packages
            </Button>
          }
        />
      ) : (
        <QueryState data={receipt.data} loading={receipt.loading} error={receipt.error} onRetry={receipt.reload}>
          {(data) => <ReceiptDetails receipt={data} />}
        </QueryState>
      )}
    </PageContainer>
  )
}

function ReceiptDetails({ receipt }: { receipt: PurchaseReceipt }) {
  const next = NEXT_STEPS[receipt.kind]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <CircleCheckIcon className="size-10 text-success" />
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Payment complete</h1>
        <p className="text-sm text-muted-foreground">We&apos;ve emailed your receipt.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{receipt.title}</CardTitle>
          <CardDescription>Your code</CardDescription>
          <p className="font-mono text-2xl font-semibold tracking-wider">{receipt.code}</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <dl className="flex flex-col gap-1.5 text-sm">
            {receipt.details.map((detail) => (
              <div key={detail.label} className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{detail.label}</dt>
                <dd className="text-right">{detail.value}</dd>
              </div>
            ))}
          </dl>
          <Separator />
          <div className="flex flex-col gap-1.5">
            <h2 className="text-sm font-medium">How to use it</h2>
            <ul className="flex list-disc flex-col gap-1 pl-4 text-sm text-muted-foreground">
              {receipt.howToUse.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </div>
          <Separator />
          <dl className="flex flex-col gap-1.5 text-sm">
            <div className="flex justify-between gap-4 font-semibold">
              <dt>Paid</dt>
              <dd>
                <Money cents={receipt.amountCents} />
              </dd>
            </div>
            <div className="flex justify-between gap-4 text-muted-foreground">
              <dt>Date</dt>
              <dd>{formatDateTime(receipt.createdAt)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-muted-foreground">
              <dt>Receipt</dt>
              <dd className="font-mono text-xs">{receipt.id}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center print:hidden">
        <Button variant="outline" onClick={() => window.print()}>
          <PrinterIcon data-icon="inline-start" />
          Print receipt
        </Button>
        <Button render={<Link href={next.href} />} nativeButton={false}>
          {next.label}
        </Button>
      </div>
    </div>
  )
}
