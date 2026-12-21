"use client"

import type { ReactNode } from "react"
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form"

import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldContent, FieldError, FieldLabel } from "@/components/ui/field"

type FormCheckboxFieldProps<T extends FieldValues, TOutput extends FieldValues = T> = {
  control: Control<T, unknown, TOutput>
  name: FieldPath<T>
  label: ReactNode
}

export function FormCheckboxField<T extends FieldValues, TOutput extends FieldValues = T>({
  control,
  name,
  label,
}: FormCheckboxFieldProps<T, TOutput>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field orientation="horizontal" data-invalid={fieldState.invalid}>
          <Checkbox
            id={field.name}
            checked={field.value === true}
            onCheckedChange={field.onChange}
            onBlur={field.onBlur}
            aria-invalid={fieldState.invalid}
          />
          <FieldContent>
            <FieldLabel htmlFor={field.name} className="font-normal">
              {label}
            </FieldLabel>
            {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
          </FieldContent>
        </Field>
      )}
    />
  )
}
