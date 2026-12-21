"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField } from "@/components/backoffice/labelled-field"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useApi } from "@/hooks/use-api"
import { getTermsEditor, publishTerms, saveCurrentTerms } from "@/lib/api/admin-content"
import { errorMessage } from "@/lib/api/errors"
import { formatDate } from "@/lib/format"

export function TermsPage() {
  const terms = useApi("admin-terms", getTermsEditor)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Terms" description="Checkout uses the current version. Publishing a new version leaves the older ones on record." />
      <QueryState data={terms.data} loading={terms.loading} error={terms.error} onRetry={terms.reload}>
        {(data) => {
          const current = data.versions.find((version) => version.version === data.currentVersion)
          return (
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_18rem]">
              <Editor version={data.currentVersion} paragraphs={current?.paragraphs.join("\n") ?? ""} onSaved={terms.reload} />
              <AdminSection title="Versions" description="Kept on record for past bookings.">
                <ul className="flex flex-col divide-y">
                  {data.versions.map((version) => (
                    <li key={version.version} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                      <span className="flex flex-col">
                        <span className="font-mono text-xs">{version.version}</span>
                        <span className="text-xs text-muted-foreground">{formatDate(version.publishedAt)}</span>
                      </span>
                      {version.version === data.currentVersion ? <Badge variant="success">Current</Badge> : null}
                    </li>
                  ))}
                </ul>
              </AdminSection>
            </div>
          )
        }}
      </QueryState>
    </div>
  )
}

function Editor({ version, paragraphs, onSaved }: { version: string; paragraphs: string; onSaved: () => void }) {
  const [text, setText] = useState(paragraphs)
  const [nextVersion, setNextVersion] = useState("")
  const [pending, setPending] = useState(false)

  async function saveCurrent() {
    setPending(true)
    try {
      await saveCurrentTerms({ paragraphsText: text })
      toast.success("Terms saved")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  async function publish() {
    setPending(true)
    try {
      await publishTerms({ version: nextVersion, paragraphsText: text })
      toast.success("New version published")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Current terms"
      action={<Badge variant="secondary" className="font-mono">{version}</Badge>}
      footer={
        <Button disabled={pending} onClick={() => void saveCurrent()}>
          Save this version
        </Button>
      }
    >
      <LabelledField id="terms-text" label="Clauses" description="One clause per line. Save edits the current version in place.">
        <Textarea id="terms-text" rows={12} value={text} onChange={(event) => setText(event.target.value)} />
      </LabelledField>
      <div className="flex flex-wrap items-end gap-2 rounded-lg border border-dashed p-3">
        <LabelledField id="terms-next" label="Publish as a new version" description="It becomes the current version straight away." className="max-w-xs">
          <Input id="terms-next" value={nextVersion} placeholder="tc-2026-12" onChange={(event) => setNextVersion(event.target.value)} />
        </LabelledField>
        <Button variant="outline" className="mb-6" disabled={pending || !nextVersion.trim()} onClick={() => void publish()}>
          Publish new version
        </Button>
      </div>
    </AdminSection>
  )
}
