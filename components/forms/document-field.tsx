"use client"

import { FileTextIcon, XIcon } from "lucide-react"
import { useRef, useState, type ChangeEvent } from "react"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { DOG_DOCUMENT_ACCEPT, DOG_DOCUMENT_TYPES, MAX_DOG_DOCUMENT_BYTES } from "@/lib/validation/dog-document"

export type ChosenDocument = {
  file: File
  fileName: string
  mimeType: (typeof DOG_DOCUMENT_TYPES)[number]
  sizeBytes: number
  previewUrl: string
}

type DocumentFieldProps = {
  id: string
  label: string
  description?: string
  disabled?: boolean
  onChosen: (file: ChosenDocument) => void
}

export function DocumentField({ id, label, description, disabled, onChosen }: DocumentFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)
  const [chosen, setChosen] = useState<ChosenDocument | null>(null)

  function clear() {
    if (chosen) URL.revokeObjectURL(chosen.previewUrl)
    setChosen(null)
    setError(undefined)
    if (inputRef.current) inputRef.current.value = ""
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    setError(undefined)
    if (!file) return
    if (!DOG_DOCUMENT_TYPES.includes(file.type as (typeof DOG_DOCUMENT_TYPES)[number])) {
      setError("Use a PDF, JPG, PNG or WebP file.")
      return
    }
    if (file.size > MAX_DOG_DOCUMENT_BYTES) {
      setError("Choose a file under 10 MB.")
      return
    }
    setPending(true)
    const previewUrl = URL.createObjectURL(file)
    const next = {
      file,
      fileName: file.name,
      mimeType: file.type as ChosenDocument["mimeType"],
      sizeBytes: file.size,
      previewUrl,
    }
    setChosen(next)
    onChosen(next)
    setPending(false)
  }

  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        ref={inputRef}
        id={id}
        type="file"
        accept={DOG_DOCUMENT_ACCEPT}
        disabled={disabled || pending}
        onChange={handleChange}
        aria-invalid={!!error}
      />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {pending ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner /> Checking file…
        </p>
      ) : null}
      {error ? <FieldError>{error}</FieldError> : null}
      {chosen ? (
        <div className="flex items-center gap-3 rounded-lg border p-2">
          <FileTextIcon className="size-5 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate text-sm">{chosen.fileName}</span>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove selected file" onClick={clear}>
            <XIcon />
          </Button>
        </div>
      ) : null}
    </Field>
  )
}
