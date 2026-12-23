"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { FormCheckboxField } from "@/components/forms/form-checkbox-field"
import { FormError } from "@/components/forms/form-error"
import { FormSelectField } from "@/components/forms/form-select-field"
import { FormTextField } from "@/components/forms/form-text-field"
import { FormTextareaField } from "@/components/forms/form-textarea-field"
import { PhotoField } from "@/components/forms/photo-field"
import { DogAvatar } from "@/components/shared/dog-avatar"
import { StatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { createDog, updateDog, uploadDogPhoto } from "@/lib/api/dogs"
import { errorMessage } from "@/lib/api/errors"
import { todaySydney } from "@/lib/format"
import { INTRO_STATUS } from "@/lib/status"
import type { Dog } from "@/lib/types"
import { dogProfileSchema, type DogProfileInput, type DogProfileValues } from "@/lib/validation/dog"

const SEX_OPTIONS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
]

const EMPTY: DogProfileInput = {
  name: "",
  breed: "",
  sex: "female",
  weightKg: "",
  birthDate: "",
  desexed: false,
  medications: "",
  fleaTreatment: "",
  vetClinic: "",
  vetPhone: "",
  haircutNotes: "",
  photoUrl: null,
}

function valuesFrom(dog: Dog): DogProfileInput {
  return {
    name: dog.name,
    breed: dog.breed,
    sex: dog.sex,
    weightKg: String(dog.weightKg),
    birthDate: dog.birthDate,
    desexed: dog.desexed,
    medications: dog.medications,
    fleaTreatment: dog.fleaTreatment,
    vetClinic: dog.vet.clinic,
    vetPhone: dog.vet.phone,
    haircutNotes: dog.haircutNotes,
    photoUrl: dog.photoUrl,
  }
}

type DogProfileFormProps = {
  dog?: Dog
  emergencyContact?: { name: string; phone: string }
  onSaved: (dog: Dog) => void
}

export function DogProfileForm({ dog, emergencyContact, onSaved }: DogProfileFormProps) {
  const [failure, setFailure] = useState<string>()
  const [photoName, setPhotoName] = useState("")
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const form = useForm<DogProfileInput, unknown, DogProfileValues>({
    resolver: zodResolver(dogProfileSchema),
    defaultValues: dog ? valuesFrom(dog) : EMPTY,
  })
  const pending = form.formState.isSubmitting
  const photoUrl = useWatch({ control: form.control, name: "photoUrl" })

  async function onSubmit() {
    setFailure(undefined)
    const values = form.getValues()
    try {
      const saved = dog ? await updateDog(dog.id, values) : await createDog(values)
      if (photoFile) await uploadDogPhoto(saved.id, photoFile)
      toast.success(dog ? `${saved.name} updated` : `${saved.name} added`)
      onSaved(saved)
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <FormError message={failure} />
      {dog ? (
        <div className="flex flex-wrap items-center gap-3">
          <DogAvatar dog={{ name: dog.name, photoUrl }} size="lg" />
          <StatusBadge status={dog.introStatus} map={INTRO_STATUS} />
          {dog.flags.map((flag) => (
            <Badge key={flag.label} variant={flag.type === "medical" ? "warning" : "secondary"}>
              {flag.label}
            </Badge>
          ))}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormTextField control={form.control} name="name" label="Name" autoComplete="off" />
              <FormTextField control={form.control} name="breed" label="Breed" autoComplete="off" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormSelectField control={form.control} name="sex" label="Sex" options={SEX_OPTIONS} />
              <FormTextField control={form.control} name="weightKg" label="Weight (kg)" inputMode="decimal" />
              <FormTextField control={form.control} name="birthDate" label="Date of birth" type="date" max={todaySydney()} />
            </div>
            <FormCheckboxField control={form.control} name="desexed" label="Desexed" />
            <PhotoField
              id="dog-photo"
              label="Photo"
              description="Shown on your dog's card."
              value={photoName}
              retainPreview
              onChange={setPhotoName}
              onFile={setPhotoFile}
              existingUrl={dog?.photoUrl}
              onPreviewUrl={(url) => form.setValue("photoUrl", url, { shouldDirty: true })}
            />
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Health</CardTitle>
          <CardDescription>Tell the team about medication, flea treatment and your vet.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <FormTextareaField control={form.control} name="medications" label="Medications" rows={2} />
            <FormTextField control={form.control} name="fleaTreatment" label="Flea and worming treatment" />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormTextField control={form.control} name="vetClinic" label="Vet clinic" />
              <FormTextField control={form.control} name="vetPhone" label="Vet phone" type="tel" />
            </div>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Haircut</CardTitle>
          <CardDescription>What the groomer should know: length, style, anything to avoid.</CardDescription>
        </CardHeader>
        <CardContent>
          <FormTextareaField control={form.control} name="haircutNotes" label="Haircut notes" rows={3} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Emergency contact</CardTitle>
          <CardDescription>Shared across your dogs. Edit it from your profile.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm">
          {emergencyContact?.name ? (
            <p>
              {emergencyContact.name}
              {emergencyContact.phone ? ` · ${emergencyContact.phone}` : ""}
            </p>
          ) : (
            <p className="text-muted-foreground">No emergency contact on your profile yet.</p>
          )}
        </CardContent>
      </Card>

      <Button type="submit" className="self-start" disabled={pending}>
        {pending ? <Spinner data-icon="inline-start" /> : null}
        {dog ? "Save changes" : "Add dog"}
      </Button>
    </form>
  )
}
