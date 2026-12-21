"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useState, type ReactElement } from "react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { FormError } from "@/components/forms/form-error"
import { FormSelectField } from "@/components/forms/form-select-field"
import { FormTextField } from "@/components/forms/form-text-field"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { addDog } from "@/lib/api/dogs"
import { errorMessage } from "@/lib/api/errors"
import { todaySydney } from "@/lib/format"
import type { Dog } from "@/lib/types"
import { dogSchema, type DogInput, type DogValues } from "@/lib/validation/dog"

const SEX_OPTIONS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
]

const EMPTY_DOG: DogInput = { name: "", breed: "", sex: "female", weightKg: "", birthDate: "", desexed: false }

type AddDogDialogProps = {
  trigger: ReactElement
  onAdded: (dog: Dog) => void
}

export function AddDogDialog({ trigger, onAdded }: AddDogDialogProps) {
  const [open, setOpen] = useState(false)
  const [failure, setFailure] = useState<string>()
  const form = useForm<DogInput, unknown, DogValues>({
    resolver: zodResolver(dogSchema),
    defaultValues: EMPTY_DOG,
  })
  const pending = form.formState.isSubmitting

  function handleOpenChange(next: boolean) {
    if (pending) return
    setOpen(next)
    if (!next) {
      form.reset(EMPTY_DOG)
      setFailure(undefined)
    }
  }

  async function onSubmit() {
    setFailure(undefined)
    try {
      const dog = await addDog(form.getValues())
      toast.success(`${dog.name} added`)
      onAdded(dog)
      handleOpenChange(false)
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a dog</DialogTitle>
          <DialogDescription>
            New dogs start with an Intro Assessment before joining group care. You can add health details later.
          </DialogDescription>
        </DialogHeader>
        <form id="add-dog-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <FormError message={failure} />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormTextField control={form.control} name="name" label="Name" autoComplete="off" />
              <FormTextField control={form.control} name="breed" label="Breed" autoComplete="off" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormSelectField control={form.control} name="sex" label="Sex" options={SEX_OPTIONS} />
              <FormTextField control={form.control} name="weightKg" label="Weight (kg)" inputMode="decimal" />
              <FormTextField control={form.control} name="birthDate" label="Date of birth" type="date" max={todaySydney()} />
            </div>
            <Controller
              control={form.control}
              name="desexed"
              render={({ field }) => (
                <Field orientation="horizontal">
                  <Checkbox id="desexed" checked={field.value} onCheckedChange={field.onChange} />
                  <FieldLabel htmlFor="desexed" className="font-normal">
                    Desexed
                  </FieldLabel>
                </Field>
              )}
            />
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" form="add-dog-form" disabled={pending}>
            {pending ? <Spinner data-icon="inline-start" /> : null}
            Add dog
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
