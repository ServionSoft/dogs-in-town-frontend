"use client"

import { HourglassIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Controller, type Control } from "react-hook-form"
import { z } from "zod"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { generalTerms, loadTerms, type Consent } from "@/lib/booking/consents"
import type { ServiceCategory } from "@/lib/types"

export type Consents = Record<string, boolean>

export function consentSchema(consents: Consent[]) {
  return z.object(
    Object.fromEntries(
      consents.map((consent) => [
        consent.id,
        consent.required ? z.literal(true, "Please tick to continue.") : z.boolean(),
      ])
    )
  )
}

type TermsSectionProps = {
  category: ServiceCategory
  consents: Consent[]
  control: Control<Consents>
}

export function TermsSection({ category, consents, control }: TermsSectionProps) {
  const [terms, setTerms] = useState<string[]>(generalTerms())
  useEffect(() => {
    void loadTerms().then(() => setTerms(generalTerms()))
  }, [])
  return (
    <>
      {category.flow === "request" ? (
        <Alert>
          <HourglassIcon />
          <AlertTitle>This is a booking request</AlertTitle>
          <AlertDescription>
            {category.paymentMode === "deposit"
              ? "We charge the deposit now. Staff review your request and confirm by email, usually within one business day."
              : "We take payment now. Staff review your request and confirm by email, usually within one business day."}
          </AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Terms for {category.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="flex list-disc flex-col gap-1.5 pl-4 text-sm text-muted-foreground">
            {[...category.rules, ...terms].map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <FieldGroup className="gap-4">
        {consents.map((consent) => (
          <Controller
            key={consent.id}
            control={control}
            name={consent.id}
            render={({ field, fieldState }) => (
              <Field orientation="horizontal" data-invalid={fieldState.invalid}>
                <Checkbox
                  id={`consent-${consent.id}`}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  aria-invalid={fieldState.invalid}
                />
                <div className="flex flex-col gap-1">
                  <FieldLabel htmlFor={`consent-${consent.id}`} className="font-normal">
                    {consent.required ? consent.label : `${consent.label} (optional)`}
                  </FieldLabel>
                  {consent.href ? (
                    <a
                      href={consent.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary underline underline-offset-4"
                    >
                      Read the full terms and conditions
                    </a>
                  ) : null}
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </div>
              </Field>
            )}
          />
        ))}
      </FieldGroup>
    </>
  )
}
