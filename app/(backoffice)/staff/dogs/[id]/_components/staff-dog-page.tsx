"use client"

import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField } from "@/components/backoffice/labelled-field"
import { OptionSelect } from "@/components/backoffice/option-select"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useApi } from "@/hooks/use-api"
import { errorMessage } from "@/lib/api/errors"
import { addDogFlag, getStaffDog, removeDogFlag, setDogIntroStatus } from "@/lib/api/staff-dogs"
import { formatDate } from "@/lib/format"
import { INTRO_STATUS } from "@/lib/status"
import type { IntroStatus } from "@/lib/types"

const INTRO_ITEMS = (Object.keys(INTRO_STATUS) as IntroStatus[]).map((status) => ({
  value: status,
  label: INTRO_STATUS[status].label,
}))

const FLAG_TYPES = [
  { value: "behaviour" as const, label: "Behaviour" },
  { value: "medical" as const, label: "Medical" },
]

export function StaffDogPage({ dogId }: { dogId: string }) {
  const dog = useApi(`staff-dog:${dogId}`, () => getStaffDog(dogId))
  return (
    <QueryState data={dog.data} loading={dog.loading} error={dog.error} onRetry={dog.reload}>
      {(detail) => <DogFile detail={detail} onChanged={dog.reload} />}
    </QueryState>
  )
}

function DogFile({ detail, onChanged }: { detail: Awaited<ReturnType<typeof getStaffDog>>; onChanged: () => void }) {
  const [flagType, setFlagType] = useState<(typeof FLAG_TYPES)[number]["value"]>("behaviour")
  const [flagLabel, setFlagLabel] = useState("")
  const [pending, setPending] = useState(false)

  async function run(action: () => Promise<unknown>, message: string) {
    setPending(true)
    try {
      await action()
      toast.success(message)
      onChanged()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={detail.name}
        description={
          <Link href={`/staff/clients/${detail.clientId}`} className="underline">
            {detail.clientName}
          </Link>
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <AdminSection title="Profile" description={`${detail.breed} · ${detail.sex} · ${detail.weightKg} kg · ${detail.desexed ? "Desexed" : "Not desexed"}`}>
          <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[8rem_1fr]">
            <dt className="text-muted-foreground">Born</dt>
            <dd>{formatDate(detail.birthDate)}</dd>
            <dt className="text-muted-foreground">Medications</dt>
            <dd>{detail.medications || "None"}</dd>
            <dt className="text-muted-foreground">Flea treatment</dt>
            <dd>{detail.fleaTreatment || "None"}</dd>
            <dt className="text-muted-foreground">Vet</dt>
            <dd>
              {detail.vetClinic || "Not recorded"} {detail.vetPhone}
            </dd>
            <dt className="text-muted-foreground">Haircut</dt>
            <dd>{detail.haircutNotes || "No notes."}</dd>
          </dl>
        </AdminSection>
        <AdminSection title="Intro assessment" description="Changes save straight away.">
          <LabelledField id="intro-status" label="Status" className="max-w-xs">
            <OptionSelect
              id="intro-status"
              items={INTRO_ITEMS}
              value={detail.introStatus}
              onChange={(value) => void run(() => setDogIntroStatus(detail.id, value), "Intro status updated")}
            />
          </LabelledField>
        </AdminSection>
        <AdminSection
          title="Flags"
          description="Behaviour and medical notes for the team."
          action={<Badge variant={detail.flags.length > 0 ? "warning" : "secondary"}>{detail.flags.length}</Badge>}
        >
          {detail.flags.length === 0 ? <p className="text-sm text-muted-foreground">No flags.</p> : null}
          <ul className="flex flex-col divide-y rounded-lg border text-sm">
            {detail.flags.map((flag) => (
              <li key={`${flag.type}-${flag.label}`} className="flex items-center justify-between gap-2 px-3 py-2">
                <span className="flex items-center gap-2">
                  <Badge variant={flag.type === "medical" ? "destructive" : "warning"} className="capitalize">
                    {flag.type}
                  </Badge>
                  {flag.label}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => void run(() => removeDogFlag(detail.id, flag.type, flag.label), "Flag removed")}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
          <div className="grid items-end gap-3 sm:grid-cols-[10rem_1fr_auto]">
            <LabelledField id="flag-type" label="Type">
              <OptionSelect id="flag-type" items={FLAG_TYPES} value={flagType} onChange={setFlagType} />
            </LabelledField>
            <LabelledField id="flag-label" label="Flag">
              <Input id="flag-label" value={flagLabel} onChange={(event) => setFlagLabel(event.target.value)} placeholder="e.g. Nervous with clippers" />
            </LabelledField>
            <Button
              variant="outline"
              disabled={pending || flagLabel.trim().length < 2}
              onClick={() => void run(() => addDogFlag(detail.id, flagType, flagLabel), "Flag added")}
            >
              Add flag
            </Button>
          </div>
        </AdminSection>
        <Card>
          <CardHeader>
            <CardTitle>Groom history</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {detail.groomHistory.length === 0 ? <p className="text-muted-foreground">No grooms yet.</p> : null}
            {detail.groomHistory.map((cut) => (
              <p key={cut.id}>
                <Link href={`/staff/grooming/${cut.id}`} className="underline">
                  {formatDate(cut.startAt)}
                </Link>{" "}
                · {cut.categoryName}
                {cut.notes ? ` — ${cut.notes}` : ""}
              </p>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
