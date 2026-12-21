"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { DataTable, type Column } from "@/components/shared/data-table"
import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { useApi } from "@/hooks/use-api"
import { listMyReceipts, type ReceiptSummary } from "@/lib/api/receipts"
import { formatDateTime } from "@/lib/format"

const COLUMNS: Column<ReceiptSummary>[] = [
  { key: "when", header: "Date", cell: (receipt) => formatDateTime(receipt.createdAt) },
  { key: "what", header: "Receipt", cell: (receipt) => receipt.title },
  { key: "amount", header: "Amount", className: "text-right", cell: (receipt) => <Money cents={receipt.amountCents} /> },
]

export function ReceiptsPage() {
  const router = useRouter()
  const [page, setPage] = useState(1)
  const receipts = useApi(`my-receipts:${page}`, () => listMyReceipts(page))
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Receipts" description="Payments and purchases on your account." />
      <QueryState data={receipts.data} loading={receipts.loading} error={receipts.error} onRetry={receipts.reload}>
        {(data) => (
          <DataTable
            columns={COLUMNS}
            rows={data.items}
            rowKey={(receipt) => receipt.id}
            onRowClick={(receipt) => router.push(`/account/receipts/${receipt.id}`)}
            empty="No receipts yet."
            pagination={{ page: data.page, pageSize: data.pageSize, total: data.total, onPageChange: setPage }}
          />
        )}
      </QueryState>
      <p className="text-sm text-muted-foreground">
        Open a receipt to print it. You can also browse{" "}
        <Link href="/account/bookings" className="underline">
          bookings
        </Link>
        .
      </p>
    </div>
  )
}
