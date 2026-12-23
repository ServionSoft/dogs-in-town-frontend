"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Money } from "@/components/shared/money"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { cancelMyMembership, changeMyMembershipPlan, requestMembershipPause, uploadPauseProof } from "@/lib/api/membership-actions"
import { errorMessage } from "@/lib/api/errors"
import type { MembershipView } from "@/lib/api/commerce"
import type { MembershipPlan } from "@/lib/types"
import { formatDate, todaySydney } from "@/lib/format"
import { MEMBERSHIP_STATUS } from "@/lib/status"

export function MembershipCard({
  item,
  plans,
  onChanged,
}: {
  item: MembershipView
  plans: MembershipPlan[]
  onChanged: () => void
}) {
  const allowance = item.plan?.visitsPerWeek ?? 0
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>{item.plan?.name ?? "Membership"}</CardTitle>
          <StatusBadge status={item.status} map={MEMBERSHIP_STATUS} />
        </div>
        <CardDescription>
          {item.dogNames.join(", ")} · {item.code} · {item.visitsUsedThisWeek} of {allowance} visits used this week
          {item.nextChargeAt ? ` · next charge ${formatDate(item.nextChargeAt)}` : ""}
          {item.plan ? (
            <>
              {" "}
              · <Money cents={item.plan.weeklyPriceCents} /> a week
            </>
          ) : null}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {item.status === "pause_requested" ? (
          <p className="text-sm text-muted-foreground">
            Awaiting manager approval
            {item.pauseRequest ? ` for ${formatDate(item.pauseRequest.from)} to ${formatDate(item.pauseRequest.to)}` : ""}. A pause
            does not start until the team approves it.
          </p>
        ) : null}
        {item.status === "active" || item.status === "payment_failed" ? (
          <>
            {item.status === "active" ? (
              <PlanChange membershipId={item.id} plans={plans} currentPlanId={item.planId} onChanged={onChanged} />
            ) : (
              <p className="text-sm text-destructive">The weekly charge failed. Update your saved card before the next visit allowance is used.</p>
            )}
            {item.status === "active" ? <PauseForm membershipId={item.id} onChanged={onChanged} /> : null}
            <CancelMembership membershipId={item.id} onChanged={onChanged} />
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}

function PlanChange({
  membershipId,
  plans,
  currentPlanId,
  onChanged,
}: {
  membershipId: string
  plans: MembershipPlan[]
  currentPlanId: string
  onChanged: () => void
}) {
  const [planId, setPlanId] = useState(currentPlanId)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()
  const options = plans.map((plan) => ({ value: plan.id, label: plan.name }))

  async function save() {
    setPending(true)
    setFailure(undefined)
    try {
      await changeMyMembershipPlan(membershipId, planId)
      toast.success("Plan updated. The new price applies from your next charge. Nothing is charged today.")
      onChanged()
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Field>
        <FieldLabel>Change plan</FieldLabel>
        <Select items={options} value={planId} onValueChange={(value) => setPlanId(value ?? currentPlanId)}>
          <SelectTrigger className="w-full">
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
      <p className="text-xs text-muted-foreground">No charge or refund today. The new weekly price starts on your next charge date.</p>
      {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
      <Button className="self-start" disabled={pending || planId === currentPlanId} onClick={save}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        Update plan
      </Button>
    </div>
  )
}

function PauseForm({ membershipId, onChanged }: { membershipId: string; onChanged: () => void }) {
  const [from, setFrom] = useState(todaySydney())
  const [to, setTo] = useState(todaySydney())
  const [reason, setReason] = useState("")
  const [proofFile, setProofFile] = useState<File | null>(null)
  const proofFileName = proofFile?.name ?? ""
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()

  function chooseProof(file: File | undefined) {
    setFailure(undefined)
    if (!file) {
      setProofFile(null)
      return
    }
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp"]
    if (!allowed.includes(file.type)) {
      setProofFile(null)
      setFailure("Use a PDF, JPG, PNG or WebP file.")
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setProofFile(null)
      setFailure("Choose a file under 10 MB.")
      return
    }
    setProofFile(file)
  }

  async function submit() {
    if (!proofFile) {
      setFailure("Attach proof for the pause request.")
      return
    }
    setPending(true)
    setFailure(undefined)
    try {
      const uploaded = await uploadPauseProof(membershipId, proofFile)
      await requestMembershipPause(membershipId, { from, to, reason, proofFileName: uploaded.fileName, proofFileId: uploaded.id })
      toast.success("Pause requested. It waits for a manager.")
      onChanged()
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t pt-4">
      <h3 className="text-sm font-medium">Request a pause</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={`from-${membershipId}`}>From</FieldLabel>
          <Input id={`from-${membershipId}`} type="date" value={from} min={todaySydney()} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor={`to-${membershipId}`}>To</FieldLabel>
          <Input id={`to-${membershipId}`} type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor={`reason-${membershipId}`}>Reason</FieldLabel>
        <Textarea id={`reason-${membershipId}`} value={reason} onChange={(event) => setReason(event.target.value)} rows={2} />
      </Field>
      <Field>
        <FieldLabel htmlFor={`proof-${membershipId}`}>Proof</FieldLabel>
        <Input
          id={`proof-${membershipId}`}
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          onChange={(event) => chooseProof(event.target.files?.[0])}
        />
        {proofFileName ? <p className="text-sm text-muted-foreground">Selected: {proofFileName}</p> : null}
      </Field>
      {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
      <Button variant="outline" className="self-start" disabled={pending} onClick={submit}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        Request pause
      </Button>
    </div>
  )
}

function CancelMembership({ membershipId, onChanged }: { membershipId: string; onChanged: () => void }) {
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()

  async function cancel() {
    setPending(true)
    setFailure(undefined)
    try {
      await cancelMyMembership(membershipId)
      toast.success("Membership cancelled. Weekly charges will stop.")
      onChanged()
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 border-t pt-4">
      {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
      <Button variant="outline" className="self-start" disabled={pending} onClick={cancel}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        Cancel membership
      </Button>
    </div>
  )
}
