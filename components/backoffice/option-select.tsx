import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

type OptionSelectProps<V extends string> = {
  id: string
  items: { value: V; label: string }[]
  value: V
  onChange: (value: V) => void
  className?: string
  /** Only needed when there is no visible label pointing at `id`. */
  "aria-label"?: string
}

export function OptionSelect<V extends string>({ id, items, value, onChange, className, ...props }: OptionSelectProps<V>) {
  return (
    <Select
      items={items}
      value={value}
      onValueChange={(next) => {
        const match = items.find((item) => item.value === next)
        if (match) onChange(match.value)
      }}
    >
      <SelectTrigger id={id} aria-label={props["aria-label"]} className={cn("w-full", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
