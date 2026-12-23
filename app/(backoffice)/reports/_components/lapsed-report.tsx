"use client"

import { DownloadIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { downloadCsv } from "@/components/reports/csv"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { DataTable } from "@/components/shared/data-table"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { getReportLapsed, notifyLapsedClient } from "@/lib/api/reports"
import { errorMessage } from "@/lib/api/errors"
import { formatDate } from "@/lib/format"
import { useReport } from "./report-context"

export function LapsedReport() {
  const report = useReport("lapsed", getReportLapsed)
  const [contact, setContact] = useState<{ name: string; email: string; service: string } | null>(null)
  return (
    <div className="flex flex-col gap-6">
      <QueryState data={report.data} loading={report.loading} error={report.error} onRetry={report.reload}>
        {(data) => (
          <>
            <PageHeader
              title="Lapsed clients"
              description="Dogs whose last attended visit is older than the threshold on the rules page. Weeks are measured to the end date."
              actions={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadCsv(
                      "lapsed-clients.csv",
                      ["Dog", "Owner", "Email", "Phone", "Service", "Last visit", "Weeks"],
                      data.rows.map((row) => [row.dogName, row.ownerName, row.email, row.phone, row.serviceName, row.lastVisit, row.weeksSince])
                    )
                  }
                >
                  <DownloadIcon data-icon="inline-start" />
                  Export CSV
                </Button>
              }
            />
            <DataTable
              rows={data.rows}
              rowKey={(row) => row.id}
              columns={[
                { key: "dog", header: "Dog", cell: (row) => row.dogName },
                { key: "owner", header: "Owner", cell: (row) => row.ownerName },
                { key: "contact", header: "Contact", cell: (row) => `${row.email} · ${row.phone}` },
                { key: "service", header: "Service", cell: (row) => row.serviceName },
                { key: "visit", header: "Last visit", cell: (row) => formatDate(row.lastVisit) },
                { key: "weeks", header: "Weeks", cell: (row) => row.weeksSince },
                {
                  key: "contactAction",
                  header: "",
                  cell: (row) => (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setContact({ name: row.ownerName, email: row.email, service: row.serviceName })}
                    >
                      Contact
                    </Button>
                  ),
                },
              ]}
            />
          </>
        )}
      </QueryState>
      <Dialog open={contact !== null} onOpenChange={(open) => { if (!open) setContact(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Contact {contact?.name}</DialogTitle>
            <DialogDescription>{contact?.email}</DialogDescription>
          </DialogHeader>
          <p className="text-sm">
            Hi {contact?.name}, it has been a while since {contact?.service}. We would love to see you back at Dogs in Town.
          </p>
          <div className="flex gap-2">
            <Button
              onClick={() => {
                if (!contact) return
                void notifyLapsedClient({ email: contact.email, name: contact.name, service: contact.service })
                  .then((result) => {
                    toast.success(
                      result.emailStatus === "accepted"
                        ? `Email sent to ${contact.email}`
                        : `Notice recorded for ${contact.email}. Email was not sent.`
                    )
                    setContact(null)
                  })
                  .catch((error: unknown) => toast.error(errorMessage(error)))
              }}
            >
              Queue email
            </Button>
            {contact ? (
              <Button variant="outline" render={<a href={`mailto:${contact.email}`} />} nativeButton={false}>
                Open mail
              </Button>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
