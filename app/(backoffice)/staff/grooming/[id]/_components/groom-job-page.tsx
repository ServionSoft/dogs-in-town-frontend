"use client"

import { useState } from "react"
import { toast } from "sonner"

import { PhotoField } from "@/components/forms/photo-field"
import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useApi } from "@/hooks/use-api"
import { errorMessage } from "@/lib/api/errors"
import { clearHaircutPhoto, getGroomJob, markGroomReady, saveGroomNotes, saveHaircutPhoto, setExtraChargeFlag } from "@/lib/api/grooming"
import { addStaffExtra } from "@/lib/api/staff-bookings"
import { formatDate, formatMoney } from "@/lib/format"
import { BOOKING_STATUS } from "@/lib/status"

export function GroomJobPage({ bookingId }: { bookingId: string }) {
  const job = useApi(`groom-job:${bookingId}`, () => getGroomJob(bookingId))
  return (
    <QueryState data={job.data} loading={job.loading} error={job.error} onRetry={job.reload}>
      {(detail) => <Job detail={detail} onChanged={job.reload} />}
    </QueryState>
  )
}

function Job({
  detail,
  onChanged,
}: {
  detail: Awaited<ReturnType<typeof getGroomJob>>
  onChanged: () => void
}) {
  const [notes, setNotes] = useState(detail.groomNotes)
  const [extraId, setExtraId] = useState<string | null>(null)
  const [photoName, setPhotoName] = useState(detail.haircutPhotoName ?? "")
  const [photoUrl, setPhotoUrl] = useState<string | null>(detail.haircutPhotoUrl)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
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
        title={detail.dog?.name ?? detail.reference}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {detail.categoryName} · {detail.clientName}
            <StatusBadge status={detail.status} map={BOOKING_STATUS} />
            {detail.extraChargeFlagged ? <Badge variant="warning">Extra charge flagged</Badge> : null}
          </span>
        }
        actions={
          detail.canMarkReady ? (
            <Button disabled={pending} onClick={() => void run(() => markGroomReady(detail.id), "Marked ready for pickup")}>
              Mark ready for pickup
            </Button>
          ) : null
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Dog</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {detail.dog?.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- blob: preview URLs can't go through next/image
              <img src={detail.dog.photoUrl} alt="" className="size-16 rounded-lg object-cover" />
            ) : null}
            {detail.dog ? (
              <p>
                {detail.dog.breed} · {detail.dog.weightKg} kg
                {detail.dog.weightBand ? ` · ${detail.dog.weightBand}` : ""}
              </p>
            ) : (
              <p>No dog on this booking.</p>
            )}
            <span className="flex flex-wrap gap-1">
              {detail.dog?.flags.map((flag) => (
                <Badge key={flag.label} variant="outline">
                  {flag.label}
                </Badge>
              ))}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Previous haircut notes</CardTitle>
            <CardDescription>What was asked for last time, and the notes from earlier cuts.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            {detail.dog?.haircutNotes ? (
              <p className="rounded-lg bg-muted p-3">
                <span className="font-medium">Profile note: </span>
                {detail.dog.haircutNotes}
              </p>
            ) : (
              <p className="text-muted-foreground">No profile haircut note.</p>
            )}
            {detail.previousCuts.length === 0 ? <p className="text-muted-foreground">No earlier grooms.</p> : null}
            {detail.previousCuts.map((cut) => (
              <div key={cut.id} className="flex flex-col gap-2 rounded-lg border p-3">
                <p>
                  <span className="font-medium">{formatDate(cut.startAt)}</span> · {cut.categoryName}
                </p>
                <p>{cut.notes || "No notes saved for this cut."}</p>
                {cut.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- blob: preview URLs can't go through next/image
                  <img src={cut.photoUrl} alt={`Haircut photo from ${formatDate(cut.startAt)}`} className="h-28 w-full rounded-md object-cover" />
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>This cut</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={5} />
            <Button
              className="self-start"
              variant="outline"
              disabled={pending}
              onClick={() => void run(() => saveGroomNotes(detail.id, notes), "Notes saved")}
            >
              Save notes
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Haircut photo</CardTitle>
            <CardDescription>JPG, PNG or WebP, up to 5 MB.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <PhotoField
              id="haircut-photo"
              label="Photo of this cut"
              value={photoName}
              existingUrl={detail.haircutPhotoUrl}
              retainPreview
              onChange={setPhotoName}
              onPreviewUrl={setPhotoUrl}
              onFile={setPhotoFile}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={pending || !photoFile}
                onClick={() =>
                  photoFile
                    ? void run(() => saveHaircutPhoto(detail.id, { fileName: photoName, previewUrl: photoUrl ?? "", file: photoFile }), "Haircut photo saved")
                    : undefined
                }
              >
                Save photo
              </Button>
              {detail.haircutPhotoUrl ? (
                <Button variant="ghost" disabled={pending} onClick={() => void run(() => clearHaircutPhoto(detail.id), "Haircut photo removed")}>
                  Remove photo
                </Button>
              ) : null}
            </div>
            {detail.haircutPhotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- blob: preview URLs can't go through next/image
              <img src={detail.haircutPhotoUrl} alt="Saved haircut" className="h-40 w-full rounded-lg object-cover" />
            ) : (
              <p className="text-sm text-muted-foreground">No haircut photo saved for this visit.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Extras</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {detail.extraOptions.length === 0 ? <p className="text-sm text-muted-foreground">No extras to add.</p> : null}
              {detail.extraOptions.length > 0 ? (
                <>
                  <Select
                    items={detail.extraOptions.map((option) => ({
                      value: option.id,
                      label: `${option.label}${option.fromPrice ? " from" : ""} ${formatMoney(option.priceCents)}`,
                    }))}
                    value={extraId}
                    onValueChange={setExtraId}
                  >
                    <SelectTrigger aria-label="Extra">
                      <SelectValue placeholder="Choose an extra" />
                    </SelectTrigger>
                    <SelectContent>
                      {detail.extraOptions.map((option) => (
                        <SelectItem key={option.id} value={option.id}>
                          {option.label} <Money cents={option.priceCents} />
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    disabled={pending || !extraId}
                    onClick={() => (extraId ? void run(() => addStaffExtra(detail.id, extraId), "Extra added to the balance") : undefined)}
                  >
                    Add
                  </Button>
                </>
              ) : null}
            </div>
            <Button
              variant={detail.extraChargeFlagged ? "secondary" : "outline"}
              className="self-start"
              disabled={pending}
              onClick={() =>
                void run(
                  () => setExtraChargeFlag(detail.id, !detail.extraChargeFlagged),
                  detail.extraChargeFlagged ? "Extra-charge flag cleared" : "Extra charge flagged for the front desk"
                )
              }
            >
              {detail.extraChargeFlagged ? "Clear extra-charge flag" : "Flag extra charge"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
