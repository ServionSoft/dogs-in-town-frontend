"use client"

import { Controller, type Control } from "react-hook-form"

import { FormSelectField } from "@/components/forms/form-select-field"
import { FormTextField } from "@/components/forms/form-text-field"
import { FormTextareaField } from "@/components/forms/form-textarea-field"
import { PhotoField } from "@/components/forms/photo-field"
import type { FormField } from "@/lib/booking/forms"

export type Answers = Record<string, string>

export function QuestionField({ field, control }: { field: FormField; control: Control<Answers> }) {
  const label = field.required ? field.label : `${field.label} (optional)`
  const description = field.description ?? undefined
  switch (field.kind) {
    case "textarea":
      return <FormTextareaField control={control} name={field.key} label={label} description={description} />
    case "select":
      return (
        <FormSelectField
          control={control}
          name={field.key}
          label={label}
          description={description}
          options={field.options.map((option) => ({ value: option, label: option }))}
        />
      )
    case "photo":
      return (
        <Controller
          control={control}
          name={field.key}
          render={({ field: controlled }) => (
            <PhotoField
              id={field.key}
              label={label}
              description={field.description}
              value={controlled.value ?? ""}
              onChange={controlled.onChange}
            />
          )}
        />
      )
    default:
      return <FormTextField control={control} name={field.key} label={label} description={description} />
  }
}
