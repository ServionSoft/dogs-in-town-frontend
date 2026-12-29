"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useApi } from "@/hooks/use-api"
import { listAdminFiles, listOrphanFiles, purgeFile, softDeleteFile } from "@/lib/api/admin-platform"
import { errorMessage } from "@/lib/api/errors"
import { formatDateTime } from "@/lib/format"

export function FilesPage() {
  const [query, setQuery] = useState("")
  const files = useApi(`admin-files:${query}`, () => listAdminFiles({ query: query || undefined }))
  const orphans = useApi("admin-file-orphans", listOrphanFiles)

  async function remove(id: string) {
    if (!window.confirm("Soft-delete this file? The storage object stays until a purge.")) return
    try {
      await softDeleteFile(id)
      toast.success("File soft-deleted")
      files.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  async function purge(id: string) {
    if (!window.confirm("Permanently purge this file and its storage object?")) return
    try {
      await purgeFile(id)
      toast.success("File purged")
      files.reload()
      orphans.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Files" description="Stored files, retention and controlled deletion. Active business references block purge." />
      <AdminSection title="Search">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="File name or owner email" aria-label="Search files" />
      </AdminSection>
      <QueryState data={files.data} loading={files.loading} error={files.error} onRetry={files.reload}>
        {(data) => (
          <AdminSection title="Stored files" description={`${data.usage.files} active files · ${data.usage.bytes} bytes · retention ${data.retentionDays} days`} contentClassName="px-0">
            {data.items.length === 0 ? <p className="px-4 text-sm text-muted-foreground">No files match this search.</p> : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">File</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Kind</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Uploaded</TableHead>
                    <TableHead className="pr-4 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="pl-4">{row.fileName}</TableCell>
                      <TableCell>{row.ownerName ?? "—"}{row.dogName ? ` · ${row.dogName}` : ""}</TableCell>
                      <TableCell>{row.kind}</TableCell>
                      <TableCell>{row.status}</TableCell>
                      <TableCell>{formatDateTime(row.createdAt)}</TableCell>
                      <TableCell className="pr-4 text-right">
                        <div className="flex justify-end gap-2">
                          {row.status === "active" ? <Button size="sm" variant="outline" onClick={() => void remove(row.id)}>Delete</Button> : null}
                          {row.status !== "purged" ? <Button size="sm" variant="destructive" onClick={() => void purge(row.id)}>Purge</Button> : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </AdminSection>
        )}
      </QueryState>
      <QueryState data={orphans.data} loading={orphans.loading} error={orphans.error} onRetry={orphans.reload}>
        {(rows) => (
          <AdminSection title="Orphaned files" description="Metadata with no active dog, document or booking reference.">
            {rows.length === 0 ? <p className="text-sm text-muted-foreground">No orphaned files detected.</p> : rows.map((row) => <p key={row.id} className="text-sm">{row.fileName} · {row.kind}</p>)}
          </AdminSection>
        )}
      </QueryState>
    </div>
  )
}
