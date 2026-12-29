"use client"

import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useApi } from "@/hooks/use-api"
import { getSecurityConsole, revokeAdminSession, unlockAccount } from "@/lib/api/admin-platform"
import { errorMessage } from "@/lib/api/errors"
import { formatDateTime } from "@/lib/format"

export function SecurityPage() {
  const security = useApi("admin-security", getSecurityConsole)

  async function revoke(id: string) {
    try {
      await revokeAdminSession(id)
      toast.success("Session revoked")
      security.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  async function unlock(email: string) {
    try {
      await unlockAccount(email)
      toast.success("Account unlocked")
      security.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Security" description="Active sessions, lockouts and recent authentication events. Tokens are never shown." />
      <QueryState data={security.data} loading={security.loading} error={security.error} onRetry={security.reload}>
        {(data) => (
          <>
            <AdminSection title="Locked accounts" contentClassName="px-0">
              {data.lockouts.length === 0 ? <p className="px-4 text-sm text-muted-foreground">No accounts are locked.</p> : (
                <Table>
                  <TableHeader><TableRow><TableHead className="pl-4">Email</TableHead><TableHead>Until</TableHead><TableHead className="pr-4 text-right">Unlock</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {data.lockouts.map((row) => (
                      <TableRow key={row.email}>
                        <TableCell className="pl-4">{row.email}</TableCell>
                        <TableCell>{formatDateTime(row.lockedUntil)}</TableCell>
                        <TableCell className="pr-4 text-right"><Button size="sm" variant="outline" onClick={() => void unlock(row.email)}>Unlock</Button></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </AdminSection>
            <AdminSection title="Active sessions" contentClassName="px-0">
              {data.sessions.length === 0 ? <p className="px-4 text-sm text-muted-foreground">No active platform sessions.</p> : (
                <Table>
                  <TableHeader><TableRow><TableHead className="pl-4">Account</TableHead><TableHead>Last seen</TableHead><TableHead>Device</TableHead><TableHead className="pr-4 text-right">Revoke</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {data.sessions.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="pl-4">{row.name ?? row.email ?? "Unknown"}</TableCell>
                        <TableCell>{formatDateTime(row.lastSeenAt)}</TableCell>
                        <TableCell>{row.userAgent ?? "—"}</TableCell>
                        <TableCell className="pr-4 text-right"><Button size="sm" variant="outline" onClick={() => void revoke(row.id)}>Revoke</Button></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </AdminSection>
            <AdminSection title="Recent authentication events" contentClassName="px-0">
              <Table>
                <TableHeader><TableRow><TableHead className="pl-4">When</TableHead><TableHead>Action</TableHead><TableHead className="pr-4">Summary</TableHead></TableRow></TableHeader>
                <TableBody>
                  {data.events.map((row) => (
                    <TableRow key={row.id}><TableCell className="pl-4">{formatDateTime(row.createdAt)}</TableCell><TableCell>{row.action}</TableCell><TableCell className="pr-4">{row.summary}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </AdminSection>
            <AdminSection title="Failed login attempts" contentClassName="px-0">
              <Table>
                <TableHeader><TableRow><TableHead className="pl-4">When</TableHead><TableHead>Email</TableHead><TableHead className="pr-4">Result</TableHead></TableRow></TableHeader>
                <TableBody>
                  {data.attempts.map((row) => (
                    <TableRow key={row.id}><TableCell className="pl-4">{formatDateTime(row.createdAt)}</TableCell><TableCell>{row.email}</TableCell><TableCell className="pr-4">{row.success ? "Success" : row.failureReason ?? "Failed"}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </AdminSection>
          </>
        )}
      </QueryState>
    </div>
  )
}
