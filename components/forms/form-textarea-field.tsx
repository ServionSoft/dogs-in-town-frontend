"use client"

import type { ComponentProps, ReactNode } from "react"
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"

type FormTextareaFieldProps<T extends FieldValues, TOutput extends FieldValues = T> = {
  control: Control<T, unknown, TOutput>
  name: FieldPath<T>
  label: string
  description?: ReactNode
} & Omit<ComponentProps<typeof Textarea>, "name" | "value" | "defaultValue" | "onChange" | "onBlur">

export function FormTextareaField<T extends FieldValues, TOutput extends FieldValues = T>({
  control,
  name,
  label,
  description,
  ...textareaProps
}: FormTextareaFieldProps<T, TOutput>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
          <Textarea {...textareaProps} {...field} id={field.name} aria-invalid={fieldState.invalid} />
          {description ? <FieldDescription>{description}</FieldDescription> : null}
          {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
        </Field>
      )}
    />
  )
}
