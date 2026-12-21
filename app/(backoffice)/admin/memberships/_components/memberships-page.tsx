"use client"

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
import { getCatalogueRules, updateCatalogueRules, updateMembershipPlan } from "@/lib/api/admin-products"
import { errorMessage } from "@/lib/api/errors"
import { listMembershipPlans } from "@/lib/api/catalogue"
import type { CatalogueRules, MembershipPlan } from "@/lib/types"

function dollars(cents: number) {
  return (cents / 100).toFixed(2)
}

export function MembershipsPage() {
  const plans = useApi("admin-plans", listMembershipPlans)
  const rules = useApi("admin-plan-rules", getCatalogueRules)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Memberships" description="Weekly price, visits and the setup fee. The setup fee is seeded as two weeks at the weekly price." />
      <QueryState data={rules.data} loading={rules.loading} error={rules.error} onRetry={rules.reload}>
        {(current) => <Discount rules={current} onSaved={rules.reload} />}
      </QueryState>
      <QueryState data={plans.data} loading={plans.loading} error={plans.error} onRetry={plans.reload}>
        {(rows) => (
          <div className="grid gap-4 lg:grid-cols-2">
            {rows.map((plan) => (
              <PlanEditor key={plan.id} plan={plan} />
            ))}
          </div>
        )}
      </QueryState>
    </div>
  )
}

function Discount({ rules, onSaved }: { rules: CatalogueRules; onSaved: () => void }) {
  const [percent, setPercent] = useState(String(rules.memberDiscountPercent))
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await updateCatalogueRules({
        memberDiscountPercent: Number(percent),
        longWeekendSurchargePercent: rules.longWeekendSurchargePercent,
        longWeekendDatesText: rules.longWeekendDates.join("\n"),
        groomingSeniorAge: rules.groomingSeniorAge,
        groomingEntireMaleKg: rules.groomingEntireMaleKg,
        lapsedText: Object.entries(rules.lapsedWeeksByCategoryId).map(([id, weeks]) => `${id} ${weeks}`).join("\n"),
        chargeLimitText: rules.chargeLimitCents === null ? "" : (rules.chargeLimitCents / 100).toFixed(2),
      })
      toast.success("Member discount saved")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Member discount"
      description="Taken off grooming for clients with an active membership."
      footer={
        <Button disabled={pending} onClick={() => void save()}>
          Save discount
        </Button>
      }
    >
      <LabelledField id="member-discount" label="Discount" className="max-w-40">
        <InputGroup>
          <InputGroupInput id="member-discount" inputMode="numeric" value={percent} onChange={(event) => setPercent(event.target.value)} />
          <InputGroupAddon align="inline-end">
            <InputGroupText>%</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </LabelledField>
    </AdminSection>
  )
}

function PlanEditor({ plan }: { plan: MembershipPlan }) {
  const [weekly, setWeekly] = useState(dollars(plan.weeklyPriceCents))
  const [visits, setVisits] = useState(String(plan.visitsPerWeek))
  const [setup, setSetup] = useState(dollars(plan.setupFeeCents))
  const [pending, setPending] = useState(false)

  async function save(setupFee = setup) {
    setPending(true)
    try {
      await updateMembershipPlan(plan.id, { weeklyPrice: weekly, visitsPerWeek: Number(visits), setupFee })
      toast.success("Plan saved")
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  const id = (field: string) => `${plan.id}-${field}`

  return (
    <AdminSection
      title={plan.name}
      footer={
        <>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => {
              const twoWeeks = (Number(weekly) * 2).toFixed(2)
              setSetup(twoWeeks)
              void save(twoWeeks)
            }}
          >
            Set setup fee to 2 weeks
          </Button>
          <Button disabled={pending} onClick={() => void save()}>
            Save plan
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <LabelledField id={id("weekly")} label="Weekly price">
          <MoneyInput id={id("weekly")} value={weekly} onChange={setWeekly} className="w-full" />
        </LabelledField>
        <LabelledField id={id("visits")} label="Visits per week">
          <Input id={id("visits")} inputMode="numeric" value={visits} onChange={(event) => setVisits(event.target.value)} />
        </LabelledField>
        <LabelledField id={id("setup")} label="Setup fee">
          <MoneyInput id={id("setup")} value={setup} onChange={setSetup} className="w-full" />
        </LabelledField>
      </div>
    </AdminSection>
  )
}
