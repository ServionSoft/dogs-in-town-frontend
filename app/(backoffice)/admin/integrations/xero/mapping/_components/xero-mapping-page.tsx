"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useApi } from "@/hooks/use-api"
import { errorMessage } from "@/lib/api/errors"
import { getXeroMappings, saveXeroMappings } from "@/lib/api/integrations"
import type { XeroMapping } from "@/lib/types"

export function XeroMappingPage() {
  const mappings = useApi("xero-mappings", getXeroMappings)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Xero mapping" description="Transaction type to account, tax rate and site tracking category." />
      <Alert>
        <AlertTitle>Pending accountant approval</AlertTitle>
        <AlertDescription>
          These are placeholder values until the chart of accounts is confirmed. Nothing is posted to Xero from this screen.
        </AlertDescription>
      </Alert>
      <QueryState data={mappings.data} loading={mappings.loading} error={mappings.error} onRetry={mappings.reload}>
        {(rows) => <MappingEditor rows={rows} onSaved={mappings.reload} />}
      </QueryState>
    </div>
  )
}

function MappingEditor({ rows, onSaved }: { rows: XeroMapping[]; onSaved: () => void }) {
  const [draft, setDraft] = useState(rows)
  const [pending, setPending] = useState(false)

  function update(id: string, field: "accountName" | "taxRateName" | "trackingCategory", value: string) {
    setDraft((current) => current.map((row) => (row.id === id ? { ...row, [field]: value } : row)))
  }

  async function save() {
    setPending(true)
    try {
      await saveXeroMappings({
        rows: draft.map((row) => ({
          id: row.id,
          accountName: row.accountName,
          taxRateName: row.taxRateName,
          trackingCategory: row.trackingCategory,
        })),
      })
      toast.success("Mapping saved")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Account mapping"
      contentClassName="px-0"
      footer={
        <Button disabled={pending} onClick={() => void save()}>
          Save mapping
        </Button>
      }
    >
      <Table className="min-w-[44rem]">
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Transaction</TableHead>
            <TableHead>Account</TableHead>
            <TableHead>Tax rate</TableHead>
            <TableHead className="pr-4">Tracking category</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {draft.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="pl-4 font-medium">{row.transactionType}</TableCell>
              <TableCell>
                <Input aria-label={`${row.transactionType} account`} value={row.accountName} onChange={(event) => update(row.id, "accountName", event.target.value)} />
              </TableCell>
              <TableCell>
                <Input aria-label={`${row.transactionType} tax rate`} value={row.taxRateName} onChange={(event) => update(row.id, "taxRateName", event.target.value)} />
              </TableCell>
              <TableCell className="pr-4">
                <Input aria-label={`${row.transactionType} tracking`} value={row.trackingCategory} onChange={(event) => update(row.id, "trackingCategory", event.target.value)} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </AdminSection>
  )
}
