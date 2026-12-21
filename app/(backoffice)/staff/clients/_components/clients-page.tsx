"use client"

import { SearchIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { DataTable, type Column } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { useApi } from "@/hooks/use-api"
import { useSession } from "@/hooks/use-session"
import { searchClients, type ClientListItem } from "@/lib/api/clients"

const COLUMNS: Column<ClientListItem>[] = [
  { key: "name", header: "Client", cell: (row) => <span className="font-medium">{row.name}</span> },
  { key: "email", header: "Email", cell: (row) => <span className="text-muted-foreground">{row.email}</span> },
  { key: "phone", header: "Phone", cell: (row) => row.phone },
  { key: "dogs", header: "Dogs", cell: (row) => row.dogNames.join(", ") || "—" },
]

export function ClientsPage() {
  const { session } = useSession()
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const siteId = session?.activeSiteId ?? null
  const results = useApi(siteId ? `clients:${siteId}:${query}:${page}` : null, () =>
    searchClients({ query, siteId: siteId ?? undefined, page })
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Clients"
        description="Search by name, email, phone or dog."
        actions={
          <InputGroup className="w-72 bg-card">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              placeholder="Name, email, phone or dog"
              aria-label="Search clients"
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
            />
          </InputGroup>
        }
      />
      <QueryState data={results.data} loading={results.loading} error={results.error} onRetry={results.reload}>
        {(data) => (
          <DataTable
            columns={COLUMNS}
            rows={data.items}
            rowKey={(row) => row.id}
            empty="No clients match."
            onRowClick={(row) => router.push(`/staff/clients/${row.id}`)}
            pagination={{ page: data.page, pageSize: data.pageSize, total: data.total, onPageChange: setPage }}
          />
        )}
      </QueryState>
    </div>
  )
}
