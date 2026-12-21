"use client"

import { ChoiceCard } from "@/components/booking/choice-card"
import { Money } from "@/components/shared/money"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import type { AddOnOption } from "@/lib/api/booking-context"
import { ADD_ON_GROUP_LABELS, SINGLE_CHOICE_ADD_ON_GROUPS } from "@/lib/catalogue-display"
import type { AddOnGroup, Id } from "@/lib/types"

type AddOnPickerProps = {
  options: AddOnOption[]
  selected: Id[]
  onChange: (addOnIds: Id[]) => void
}

export function AddOnPicker({ options, selected, onChange }: AddOnPickerProps) {
  const groups = [...new Set(options.map((option) => option.group))]

  function toggle(option: AddOnOption, checked: boolean) {
    const without = selected.filter((id) => id !== option.id)
    if (!checked) return onChange(without)
    if (!SINGLE_CHOICE_ADD_ON_GROUPS.includes(option.group)) return onChange([...without, option.id])
    const sameGroup = new Set(options.filter((candidate) => candidate.group === option.group).map((candidate) => candidate.id))
    onChange([...without.filter((id) => !sameGroup.has(id)), option.id])
  }

  if (options.length === 0) return null

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-heading text-lg font-semibold">Add-ons</h2>
        <p className="text-sm text-muted-foreground">Optional. Some extras are paid now, others at the shop.</p>
      </div>
      {groups.map((group) => (
        <FieldSet key={group}>
          <FieldLegend>{ADD_ON_GROUP_LABELS[group]}</FieldLegend>
          {SINGLE_CHOICE_ADD_ON_GROUPS.includes(group) ? <p className="text-sm text-muted-foreground">Choose one.</p> : null}
          <div className="grid gap-2 sm:grid-cols-2">
            {options
              .filter((option) => option.group === group)
              .map((option) => (
                <ChoiceCard
                  key={option.id}
                  id={`add-on-${option.id}`}
                  disabled={!!option.unavailableReason}
                  title={option.name}
                  description={option.unavailableReason ?? quantityNote(group)}
                  aside={
                    <span className="flex flex-col">
                      {option.isFromPrice ? <span className="text-xs text-muted-foreground">from</span> : null}
                      <Money cents={option.priceCents} />
                    </span>
                  }
                  control={
                    <Checkbox
                      id={`add-on-${option.id}`}
                      checked={selected.includes(option.id)}
                      disabled={!!option.unavailableReason}
                      onCheckedChange={(checked) => toggle(option, checked)}
                    />
                  }
                >
                  <span className="pt-1.5">
                    <Badge variant={option.paymentTiming === "at_booking" ? "secondary" : "outline"}>
                      {option.paymentTiming === "at_booking" ? "Pay now" : "Pay at the shop"}
                    </Badge>
                  </span>
                </ChoiceCard>
              ))}
          </div>
        </FieldSet>
      ))}
    </div>
  )
}

function quantityNote(group: AddOnGroup) {
  return group === "transport" ? "Per visit" : "Per dog, per visit"
}
