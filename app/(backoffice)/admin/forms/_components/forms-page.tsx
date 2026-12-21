"use client"

import { PlusIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField, SwitchField } from "@/components/backoffice/labelled-field"
import { OptionSelect } from "@/components/backoffice/option-select"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useApi } from "@/hooks/use-api"
import { addQuestion, listIntakeQuestions, updateQuestion } from "@/lib/api/admin-content"
import { errorMessage } from "@/lib/api/errors"
import { SERVICE_LINE_LABELS } from "@/lib/catalogue-display"
import type { IntakeQuestion, ServiceLine } from "@/lib/types"
import { cn } from "@/lib/utils"

const LINES = Object.keys(SERVICE_LINE_LABELS) as ServiceLine[]

const KIND_ITEMS: { value: IntakeQuestion["kind"]; label: string }[] = [
  { value: "text", label: "Text" },
  { value: "textarea", label: "Long text" },
  { value: "select", label: "Choices" },
  { value: "photo", label: "Photo" },
]

export function FormsPage() {
  const questions = useApi("admin-forms", listIntakeQuestions)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Forms" description="Intake questions per service. Hide a question to take it off the booking form." />
      <QueryState data={questions.data} loading={questions.loading} error={questions.error} onRetry={questions.reload}>
        {(rows) => (
          <div className="flex flex-col gap-6">
            {LINES.map((line) => {
              const lineQuestions = rows.filter((question) => question.serviceLine === line)
              return (
                <AdminSection
                  key={line}
                  title={SERVICE_LINE_LABELS[line]}
                  action={<Badge variant="secondary">{lineQuestions.filter((question) => !question.hidden).length} shown</Badge>}
                  footer={<AddQuestion serviceLine={line} onSaved={questions.reload} />}
                >
                  {lineQuestions.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No questions yet.</p>
                  ) : (
                    lineQuestions.map((question) => <QuestionEditor key={question.id} question={question} onSaved={questions.reload} />)
                  )}
                </AdminSection>
              )
            })}
          </div>
        )}
      </QueryState>
    </div>
  )
}

function QuestionEditor({ question, onSaved }: { question: IntakeQuestion; onSaved: () => void }) {
  const [label, setLabel] = useState(question.label)
  const [kind, setKind] = useState(question.kind)
  const [optionsText, setOptionsText] = useState(question.options.join("\n"))
  const [hidden, setHidden] = useState(question.hidden)
  const [required, setRequired] = useState(question.required)
  const [pending, setPending] = useState(false)
  const id = (field: string) => `${question.id}-${field}`

  async function save() {
    setPending(true)
    try {
      await updateQuestion(question.id, {
        label,
        kind,
        required,
        optionsText,
        description: question.description,
        perBooking: question.perBooking,
        hidden,
      })
      toast.success("Question saved")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className={cn("flex flex-col gap-3 rounded-lg border p-3", hidden && "bg-muted/50")}>
      <div className="grid items-end gap-3 md:grid-cols-[1fr_10rem_auto_auto_auto]">
        <LabelledField id={id("label")} label="Question">
          <Input id={id("label")} value={label} onChange={(event) => setLabel(event.target.value)} />
        </LabelledField>
        <LabelledField id={id("kind")} label="Answer type">
          <OptionSelect id={id("kind")} items={KIND_ITEMS} value={kind} onChange={setKind} />
        </LabelledField>
        <SwitchField id={id("required")} label="Required" checked={required} onCheckedChange={setRequired} className="pb-2" />
        <SwitchField id={id("hidden")} label="Hidden" checked={hidden} onCheckedChange={setHidden} className="pb-2" />
        <Button variant="outline" disabled={pending} onClick={() => void save()}>
          Save
        </Button>
      </div>
      {kind === "select" ? (
        <LabelledField id={id("options")} label="Choices" description="One per line." className="max-w-md">
          <Textarea id={id("options")} rows={3} value={optionsText} onChange={(event) => setOptionsText(event.target.value)} />
        </LabelledField>
      ) : null}
    </div>
  )
}

function AddQuestion({ serviceLine, onSaved }: { serviceLine: ServiceLine; onSaved: () => void }) {
  const [label, setLabel] = useState("")
  const [pending, setPending] = useState(false)
  const id = `new-question-${serviceLine}`

  async function add() {
    setPending(true)
    try {
      await addQuestion(serviceLine, {
        label,
        kind: "text",
        required: false,
        optionsText: "",
        description: "",
        perBooking: false,
        hidden: false,
      })
      setLabel("")
      toast.success("Question added")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex w-full flex-wrap items-center gap-2">
      <label htmlFor={id} className="sr-only">
        New question
      </label>
      <Input id={id} className="max-w-sm flex-1" value={label} placeholder="Add a question…" onChange={(event) => setLabel(event.target.value)} />
      <Button variant="outline" disabled={pending || label.trim().length < 2} onClick={() => void add()}>
        <PlusIcon data-icon="inline-start" />
        Add question
      </Button>
    </div>
  )
}
