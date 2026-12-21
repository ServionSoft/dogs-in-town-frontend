"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import type { FormEvent } from "react"
import { useForm } from "react-hook-form"

import { useNextStep } from "@/components/booking/use-next-step"
import { WizardActions } from "@/components/booking/wizard-actions"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { consentsFor } from "@/lib/booking/consents"
import { formAnswersSchema, type FormSection } from "@/lib/booking/forms"
import type { ServiceCategory } from "@/lib/types"

import { QuestionField, type Answers } from "./question-field"
import { consentSchema, TermsSection, type Consents } from "./terms-section"

type DetailsFormProps = {
  category: ServiceCategory
  sections: FormSection[]
  savedConsents: Consents
  onConfirm: (answers: Answers, consents: Consents) => void
}

const FORM_ID = "booking-details-form"

export function DetailsForm({ category, sections, savedConsents, onConfirm }: DetailsFormProps) {
  const goNext = useNextStep("details")
  const consents = consentsFor(category)
  const answersSchema = formAnswersSchema(sections)
  const answersForm = useForm<Answers>({
    resolver: zodResolver(answersSchema),
    defaultValues: Object.fromEntries(
      sections.flatMap((section) => section.fields).map((field) => [field.key, field.defaultValue])
    ),
  })
  const consentsForm = useForm<Consents>({
    resolver: zodResolver(consentSchema(consents)),
    defaultValues: Object.fromEntries(consents.map((consent) => [consent.id, savedConsents[consent.id] ?? false])),
  })

  // Both forms validate together so every missing answer and consent shows at once.
  async function submit(event: FormEvent) {
    event.preventDefault()
    const [answersValid, consentsValid] = await Promise.all([answersForm.trigger(), consentsForm.trigger()])
    if (!answersValid || !consentsValid) return
    onConfirm(answersSchema.parse(answersForm.getValues()), consentsForm.getValues())
    goNext()
  }

  return (
    <>
      <form id={FORM_ID} onSubmit={submit} noValidate className="flex flex-col gap-4">
        {sections.map((section) => (
          <Card key={section.dogId ?? "booking"}>
            <CardHeader>
              <CardTitle>{section.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                {section.fields.map((field) => (
                  <QuestionField key={field.key} field={field} control={answersForm.control} />
                ))}
              </FieldGroup>
            </CardContent>
          </Card>
        ))}
        <TermsSection category={category} consents={consents} control={consentsForm.control} />
      </form>
      <WizardActions step="details" canContinue formId={FORM_ID} />
    </>
  )
}
