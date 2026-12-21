"use client"

import { PlusIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField } from "@/components/backoffice/labelled-field"
import { MoneyInput } from "@/components/backoffice/money-input"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { useApi } from "@/hooks/use-api"
import { getCatalogueRules, updateCatalogueRules } from "@/lib/api/admin-products"
import { errorMessage } from "@/lib/api/errors"
import { listCategories } from "@/lib/api/catalogue"
import type { CatalogueRules, ServiceCategory } from "@/lib/types"

export function RulesPage() {
  const rules = useApi("admin-rules", getCatalogueRules)
  const categories = useApi("admin-rule-categories", () => listCategories({ includeHidden: true }))
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Rules" description="Eligibility numbers the booking flow already uses, the long-weekend surcharge, and lapsed-client thresholds for the reports." />
      <QueryState data={rules.data} loading={rules.loading} error={rules.error} onRetry={rules.reload}>
        {(current) => (
          <QueryState data={categories.data} loading={categories.loading} error={categories.error} onRetry={categories.reload}>
            {(rows) => <RulesForm rules={current} categories={rows} onSaved={rules.reload} />}
          </QueryState>
        )}
      </QueryState>
    </div>
  )
}

function RulesForm({ rules, categories, onSaved }: { rules: CatalogueRules; categories: ServiceCategory[]; onSaved: () => void }) {
  const [discount, setDiscount] = useState(String(rules.memberDiscountPercent))
  const [surcharge, setSurcharge] = useState(String(rules.longWeekendSurchargePercent))
  const [dates, setDates] = useState(rules.longWeekendDates.length > 0 ? rules.longWeekendDates : [""])
  const [age, setAge] = useState(String(rules.groomingSeniorAge))
  const [weight, setWeight] = useState(String(rules.groomingEntireMaleKg))
  const [chargeLimit, setChargeLimit] = useState(rules.chargeLimitCents === null ? "" : (rules.chargeLimitCents / 100).toFixed(2))
  const [lapsed, setLapsed] = useState<Record<string, string>>(
    Object.fromEntries(categories.map((category) => [category.id, rules.lapsedWeeksByCategoryId[category.id]?.toString() ?? ""]))
  )
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await updateCatalogueRules({
        memberDiscountPercent: Number(discount),
        longWeekendSurchargePercent: Number(surcharge),
        longWeekendDatesText: dates.map((date) => date.trim()).filter(Boolean).join("\n"),
        groomingSeniorAge: Number(age),
        groomingEntireMaleKg: Number(weight),
        chargeLimitText: chargeLimit,
        lapsedText: categories
          .filter((category) => lapsed[category.id]?.trim())
          .map((category) => `${category.id} ${lapsed[category.id].trim()}`)
          .join("\n"),
      })
      toast.success("Rules saved")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  const number = (id: string, label: string, value: string, onChange: (value: string) => void, unit: string) => (
    <LabelledField id={id} label={label}>
      <InputGroup>
        <InputGroupInput id={id} inputMode="decimal" value={value} onChange={(event) => onChange(event.target.value)} />
        <InputGroupAddon align="inline-end">
          <InputGroupText>{unit}</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
    </LabelledField>
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <AdminSection title="Pricing" description="Applied to quotes in the booking flow.">
          <div className="grid gap-4 sm:grid-cols-2">
            {number("rule-discount", "Member discount", discount, setDiscount, "%")}
            {number("rule-surcharge", "Long-weekend surcharge", surcharge, setSurcharge, "%")}
          </div>
          <LabelledField id="rule-charge-limit" label="Staff charge limit" description="Leave blank for no limit. Front desk needs a manager to charge more.">
            <MoneyInput id="rule-charge-limit" value={chargeLimit} onChange={setChargeLimit} className="w-40" />
          </LabelledField>
        </AdminSection>
        <AdminSection title="Grooming eligibility" description="Used by the grooming eligibility checks at booking.">
          <div className="grid gap-4 sm:grid-cols-2">
            {number("rule-age", "Senior age", age, setAge, "years")}
            {number("rule-weight", "Entire male limit", weight, setWeight, "kg")}
          </div>
        </AdminSection>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <AdminSection
          title="Long-weekend dates"
          description="A date in the last 12 weeks adds the surcharge to a booking on that stay and increases that day's report totals."
          footer={
            <Button type="button" variant="outline" onClick={() => setDates([...dates, ""])}>
              <PlusIcon data-icon="inline-start" />
              Add date
            </Button>
          }
        >
          {dates.map((date, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                aria-label={`Long weekend ${index + 1}`}
                type="date"
                className="max-w-52"
                value={date}
                onChange={(event) => setDates(dates.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))}
              />
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={`Remove long weekend ${index + 1}`}
                onClick={() => setDates(dates.filter((_, itemIndex) => itemIndex !== index))}
              >
                <Trash2Icon />
              </Button>
            </div>
          ))}
        </AdminSection>
        <AdminSection title="Lapsed thresholds" description="Weeks since the last visit before a client shows on the lapsed report. Leave blank for none." contentClassName="gap-0">
          <ul className="flex flex-col divide-y">
            {categories.map((category) => (
              <li key={category.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                <label htmlFor={`lapsed-${category.id}`} className="text-sm">
                  {category.name}
                </label>
                <InputGroup className="w-28">
                  <InputGroupInput
                    id={`lapsed-${category.id}`}
                    inputMode="numeric"
                    value={lapsed[category.id] ?? ""}
                    onChange={(event) => setLapsed({ ...lapsed, [category.id]: event.target.value })}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>wks</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
              </li>
            ))}
          </ul>
        </AdminSection>
      </div>

      <div className="sticky bottom-4 flex justify-end">
        <Button size="lg" className="shadow-md" disabled={pending} onClick={() => void save()}>
          Save rules
        </Button>
      </div>
    </div>
  )
}
