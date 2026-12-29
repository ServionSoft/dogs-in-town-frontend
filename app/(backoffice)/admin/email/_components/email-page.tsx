"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField } from "@/components/backoffice/labelled-field"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { useApi } from "@/hooks/use-api"
import { getEmailStatus, listEmailTemplates, previewEmailTemplate, saveEmailTemplate, sendTestEmail, type EmailTemplate } from "@/lib/api/admin-platform"
import { errorMessage } from "@/lib/api/errors"
import { formatDateTime } from "@/lib/format"

export function EmailPage() {
  const status = useApi("admin-email", getEmailStatus)
  const templates = useApi("admin-email-templates", listEmailTemplates)
  const [to, setTo] = useState("")
  const [pending, setPending] = useState(false)

  async function test() {
    setPending(true)
    try {
      const result = await sendTestEmail(to)
      if (result.accepted) {
        toast.success(`Provider accepted the test message via ${result.transport}. Mailbox delivery is not confirmed.`)
      } else {
        toast.error("The provider did not accept the test message.")
      }
      status.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Email" description="Provider status, test send and templates. Secrets stay on the server." />
      <QueryState data={status.data} loading={status.loading} error={status.error} onRetry={status.reload}>
        {(data) => (
          <>
            <AdminSection title="Provider" description={data.guidance}>
              <p className="text-sm">Status: {data.configured ? `Configured (${data.provider})` : "Not configured"}</p>
              <p className="text-sm">SMTP: {data.smtp.configured ? `${data.smtp.host}:${data.smtp.port} · from ${data.smtp.from}` : "Not configured"}</p>
              <p className="text-sm">Resend: {data.resend.configured ? "Configured" : "Not configured"}</p>
              <p className="text-sm text-muted-foreground">Credentials are {data.secretsManagedBy}-managed and are never returned to the browser.</p>
            </AdminSection>
            <AdminSection title="Test email" description="Success means the configured provider accepted the message. It does not prove inbox delivery." footer={<Button disabled={pending || !to} onClick={() => void test()}>Send test</Button>}>
              <LabelledField id="test-to" label="Recipient"><Input id="test-to" type="email" value={to} onChange={(event) => setTo(event.target.value)} /></LabelledField>
            </AdminSection>
            <AdminSection title="Recent delivery history" contentClassName="px-0">
              {data.recent.length === 0 ? <p className="px-4 text-sm text-muted-foreground">No delivery rows yet.</p> : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-4">When</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead className="pr-4">Error</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.recent.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="pl-4">{formatDateTime(row.createdAt)}</TableCell>
                        <TableCell>{row.status}</TableCell>
                        <TableCell>{row.subject ?? "—"}</TableCell>
                        <TableCell className="pr-4">{row.lastError ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </AdminSection>
          </>
        )}
      </QueryState>
      <QueryState data={templates.data} loading={templates.loading} error={templates.error} onRetry={templates.reload}>
        {(rows) => <TemplateList rows={rows} onSaved={templates.reload} />}
      </QueryState>
    </div>
  )
}

function TemplateList({ rows, onSaved }: { rows: EmailTemplate[]; onSaved: () => void }) {
  const [selected, setSelected] = useState(rows[0]?.id ?? "")
  const current = rows.find((row) => row.id === selected) ?? rows[0]
  if (!current) return <p className="text-sm text-muted-foreground">No templates are stored.</p>
  return (
    <AdminSection title="Templates" description="Required variables must stay in the subject or body. Preview escapes HTML.">
      <LabelledField id="template-id" label="Template">
        <select id="template-id" className="h-9 rounded-md border px-3 text-sm" value={current.id} onChange={(event) => setSelected(event.target.value)}>
          {rows.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
        </select>
      </LabelledField>
      <TemplateEditor key={current.id} template={current} onSaved={onSaved} />
    </AdminSection>
  )
}

function TemplateEditor({ template, onSaved }: { template: EmailTemplate; onSaved: () => void }) {
  const [subject, setSubject] = useState(template.subject)
  const [bodyText, setBodyText] = useState(template.bodyText)
  const [enabled, setEnabled] = useState(template.enabled)
  const [preview, setPreview] = useState<string>()
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await saveEmailTemplate(template.id, { subject, bodyText, enabled })
      toast.success("Template saved")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  async function runPreview() {
    try {
      const values = Object.fromEntries(template.requiredVariables.map((name) => [name, name === "code" ? "123456" : `sample-${name}`]))
      const result = await previewEmailTemplate(template.id, values)
      setPreview(`${result.subject}\n\n${result.text}`)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">Variables: {template.requiredVariables.map((name) => `{{${name}}}`).join(", ") || "None"} · version {template.version}</p>
      <LabelledField id="template-subject" label="Subject"><Input id="template-subject" value={subject} onChange={(event) => setSubject(event.target.value)} /></LabelledField>
      <LabelledField id="template-body" label="Body"><Textarea id="template-body" value={bodyText} onChange={(event) => setBodyText(event.target.value)} rows={8} /></LabelledField>
      <div className="flex items-center justify-between"><span className="text-sm">Enabled</span><Switch checked={enabled} onCheckedChange={(checked) => setEnabled(Boolean(checked))} /></div>
      <div className="flex gap-2">
        <Button disabled={pending} onClick={() => void save()}>Save template</Button>
        <Button variant="outline" onClick={() => void runPreview()}>Preview</Button>
      </div>
      {preview ? <pre className="whitespace-pre-wrap rounded-md border p-3 text-sm">{preview}</pre> : null}
    </div>
  )
}
