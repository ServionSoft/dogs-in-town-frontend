import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type CountSelectProps = {
  id: string
  label: string
  value: number
  min: number
  max: number
  unit: (count: number) => string
  onChange: (value: number) => void
}

export function CountSelect({ id, label, value, min, max, unit, onChange }: CountSelectProps) {
  const options = Array.from({ length: max - min + 1 }, (_, index) => {
    const count = min + index
    return { value: String(count), label: `${count} ${unit(count)}` }
  })
  return (
    <Field className="w-auto">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select items={options} value={String(value)} onValueChange={(next) => onChange(Number(next))}>
        <SelectTrigger id={id} className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
