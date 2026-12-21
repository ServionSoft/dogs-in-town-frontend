import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { cn } from "@/lib/utils"

type MoneyInputProps = {
  id: string
  /** Dollars as typed, e.g. "45.00"; the API validates and converts. */
  value: string
  onChange: (value: string) => void
  className?: string
  "aria-label"?: string
}

export function MoneyInput({ id, value, onChange, className, ...props }: MoneyInputProps) {
  return (
    <InputGroup className={cn("w-32", className)}>
      <InputGroupAddon>
        <InputGroupText>$</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        id={id}
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={props["aria-label"]}
      />
    </InputGroup>
  )
}
