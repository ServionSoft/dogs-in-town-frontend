import type { ReactElement, ReactNode } from "react"

import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from "@/components/ui/field"

type ChoiceCardProps = {
  id: string
  title: ReactNode
  description?: ReactNode
  aside?: ReactNode
  /** A RadioGroupItem or Checkbox whose id matches `id`. */
  control: ReactElement
  disabled?: boolean
  children?: ReactNode
}

export function ChoiceCard({ id, title, description, aside, control, disabled, children }: ChoiceCardProps) {
  return (
    <FieldLabel htmlFor={id}>
      <Field orientation="horizontal" data-disabled={disabled}>
        <FieldContent>
          <FieldTitle>{title}</FieldTitle>
          {description ? <FieldDescription>{description}</FieldDescription> : null}
          {children}
        </FieldContent>
        {aside ? <div className="shrink-0 text-right text-sm">{aside}</div> : null}
        {control}
      </Field>
    </FieldLabel>
  )
}
