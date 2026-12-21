"use client"

import { BadgePercentIcon } from "lucide-react"
import Link from "next/link"

import { RulesCard } from "@/components/catalogue/rules-card"
import { Money } from "@/components/shared/money"
import { QueryState } from "@/components/shared/query-state"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buttonVariants } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useApi } from "@/hooks/use-api"
import { getMembershipCatalogue } from "@/lib/api/catalogue"
import type { MembershipPlanType } from "@/lib/types"

export function MembershipCatalogue() {
  const catalogue = useApi("membership-catalogue", getMembershipCatalogue)

  return (
    <QueryState {...catalogue} onRetry={catalogue.reload}>
      {({ plans, planLabels, rules, memberDiscountPercent }) => {
        const planTypes = Object.keys(planLabels) as MembershipPlanType[]
        const visitCounts = [...new Set(plans.map((plan) => plan.visitsPerWeek))].sort((a, b) => a - b)
        const planFor = (planType: MembershipPlanType, visits: number) =>
          plans.find((plan) => plan.planType === planType && plan.visitsPerWeek === visits)
        const example = planFor("playcare", 1)

        return (
          <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="flex min-w-0 flex-col gap-6">
              <Alert>
                <BadgePercentIcon />
                <AlertTitle>{memberDiscountPercent}% off grooming and retail</AlertTitle>
                <AlertDescription>Every active member gets the discount automatically.</AlertDescription>
              </Alert>

              <div className="max-w-full overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Visits a week</TableHead>
                      {planTypes.map((planType) => (
                        <TableHead key={planType} className="text-right whitespace-normal">
                          {planLabels[planType]}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visitCounts.map((visits) => (
                      <TableRow key={visits}>
                        <TableCell className="font-medium">{visits}</TableCell>
                        {planTypes.map((planType) => {
                          const plan = planFor(planType, visits)
                          return (
                            <TableCell key={planType} className="text-right">
                              {plan ? (
                                <Link
                                  href={`/memberships/${plan.id}/checkout`}
                                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                                  aria-label={`Choose ${plan.name}`}
                                >
                                  <Money cents={plan.weeklyPriceCents} whole />
                                  <span className="text-muted-foreground">/wk</span>
                                </Link>
                              ) : (
                                "—"
                              )}
                            </TableCell>
                          )
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <p className="text-sm text-muted-foreground">
                Choose a price to start. A one-off setup fee of 2 weeks at your plan&apos;s price is charged at
                sign-up
                {example ? (
                  <>
                    {" "}
                    (for example <Money cents={example.setupFeeCents} whole /> for 1 Playcare day a week)
                  </>
                ) : null}
                . Visits reset weekly on your joining day.
              </p>
            </div>
            <RulesCard title="Membership rules" rules={rules} />
          </div>
        )
      }}
    </QueryState>
  )
}
