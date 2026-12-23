"use client"

import { ImageIcon, XIcon } from "lucide-react"
import { useEffect, useRef, useState, type ChangeEvent } from "react"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"]

type PhotoFieldProps = {
  id: string
  label: string
  description?: string | null
  /** The chosen file's name; the mock keeps the image in the browser only. */
  value: string
  existingUrl?: string | null
  onChange: (fileName: string) => void
  /** Receives the blob preview URL, or null when the file is cleared. */
  onPreviewUrl?: (url: string | null) => void
  onFile?: (file: File | null) => void
  /** Keep the preview URL alive after unmount, so it can be shown elsewhere this session. */
  retainPreview?: boolean
}

export function PhotoField({
  id,
  label,
  description,
  value,
  existingUrl,
  onChange,
  onPreviewUrl,
  onFile,
  retainPreview,
}: PhotoFieldProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(existingUrl ?? null)
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)
  const urlRef = useRef<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(
    () => () => {
      if (!retainPreview && urlRef.current) URL.revokeObjectURL(urlRef.current)
    },
    [retainPreview]
  )

  function showPreview(url: string | null) {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = url
    setPreviewUrl(url)
    onPreviewUrl?.(url)
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    setError(undefined)
    if (!file) return
    if (!PHOTO_TYPES.includes(file.type)) {
      setError("Use a JPG, PNG or WebP image.")
      return
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError("Choose an image under 5 MB.")
      return
    }
    setPending(true)
    showPreview(URL.createObjectURL(file))
    onChange(file.name)
    onFile?.(file)
    setPending(false)
  }

  function clear() {
    showPreview(null)
    onChange("")
    onFile?.(null)
    if (inputRef.current) inputRef.current.value = ""
  }

  const shownName = value || (existingUrl && previewUrl ? "Current photo" : "")

  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleChange}
        aria-invalid={!!error}
      />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {pending ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner /> Uploading…
        </p>
      ) : null}
      {error ? <FieldError>{error}</FieldError> : null}
      {shownName || previewUrl ? (
        <div className="flex items-center gap-3 rounded-lg border p-2">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- blob: preview URLs can't go through next/image
            <img src={previewUrl} alt={`Preview of ${shownName || "photo"}`} className="size-16 rounded-md object-cover" />
          ) : (
            <ImageIcon className="size-6 text-muted-foreground" />
          )}
          <span className="min-w-0 flex-1 truncate text-sm">{shownName || "Photo ready"}</span>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove photo" onClick={clear}>
            <XIcon />
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No photo uploaded.</p>
      )}
    </Field>
  )
}
