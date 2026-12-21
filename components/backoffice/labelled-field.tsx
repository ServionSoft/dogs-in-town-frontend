import type { ReactNode } from "react"

import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

type LabelledFieldProps = {
  id: string
  label: ReactNode
  description?: ReactNode
  className?: string
  children: ReactNode
}

/** Visible label above the control; `id` must match the control's id. */
export function LabelledField({ id, label, description, className, children }: LabelledFieldProps) {
  return (
    <Field className={cn("gap-1.5", className)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
      {description ? <FieldDescription>{description}</FieldDescription> : null}
    </Field>
  )
}

type SwitchFieldProps = {
  id: string
  label: ReactNode
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  className?: string
}

export function SwitchField({ id, label, checked, onCheckedChange, className }: SwitchFieldProps) {
  return (
    <Field orientation="horizontal" className={cn("w-auto items-center gap-2", className)}>
      <Switch id={id} checked={checked} onCheckedChange={(next) => onCheckedChange(next === true)} />
      <FieldLabel htmlFor={id} className="font-normal">
        {label}
      </FieldLabel>
    </Field>
  )
}

type CheckFieldProps = {
  id: string
  label: ReactNode
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  className?: string
}

export function CheckField({ id, label, checked, onCheckedChange, disabled, className }: CheckFieldProps) {
  return (
    <Field orientation="horizontal" className={cn("w-auto items-center gap-2", className)}>
      <Checkbox id={id} checked={checked} disabled={disabled} onCheckedChange={(next) => onCheckedChange(next === true)} />
      <FieldLabel htmlFor={id} className="font-normal">
        {label}
      </FieldLabel>
    </Field>
  )
}
