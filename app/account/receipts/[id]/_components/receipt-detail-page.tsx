"use client"

import { PrinterIcon } from "lucide-react"

import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useApi } from "@/hooks/use-api"
import { getMyReceipt } from "@/lib/api/receipts"
import { formatDateTime } from "@/lib/format"

export function ReceiptDetailPage({ receiptId }: { receiptId: string }) {
  const receipt = useApi(`receipt:${receiptId}`, () => getMyReceipt(receiptId))
  return (
    <QueryState data={receipt.data} loading={receipt.loading} error={receipt.error} onRetry={receipt.reload}>
      {(data) => (
        <div className="flex flex-col gap-6">
          <PageHeader title={data.title} description={formatDateTime(data.createdAt)} />
          <Card>
            <CardHeader>
              <CardTitle>
                <Money cents={data.amountCents} />
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              {data.lines.map((line) => (
                <div key={line.label} className="flex justify-between gap-4">
                  <span className="capitalize text-muted-foreground">{line.label}</span>
                  <span>{line.value}</span>
                </div>
              ))}
              <Separator />
              <p className="text-muted-foreground">Receipt {data.id}</p>
            </CardContent>
          </Card>
          <Button variant="outline" className="self-start print:hidden" onClick={() => window.print()}>
            <PrinterIcon data-icon="inline-start" />
            Print receipt
          </Button>
        </div>
      )}
    </QueryState>
  )
}
