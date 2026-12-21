"use client"

import { useState } from "react"
import { toast } from "sonner"

import { DocumentField, type ChosenDocument } from "@/components/forms/document-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { addDogDocument, removeDogDocument } from "@/lib/api/dogs"
import { errorMessage } from "@/lib/api/errors"
import { formatDateTime } from "@/lib/format"
import type { Dog, DogDocumentKind } from "@/lib/types"

const KIND_LABEL: Record<DogDocumentKind, string> = {
  vaccination: "Vaccination",
  insurance: "Insurance",
  other: "Other",
}

export function DogDocuments({ dog, onChanged }: { dog: Dog; onChanged: () => void }) {
  const [kind, setKind] = useState<DogDocumentKind>("vaccination")
  const [chosen, setChosen] = useState<ChosenDocument | null>(null)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()

  async function upload() {
    if (!chosen) {
      setFailure("Choose a document first.")
      return
    }
    setPending(true)
    setFailure(undefined)
    try {
      await addDogDocument(dog.id, { kind, ...chosen })
      toast.success("Document added")
      setChosen(null)
      onChanged()
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  async function remove(documentId: string) {
    setPending(true)
    try {
      await removeDogDocument(dog.id, documentId)
      toast.success("Document removed")
      onChanged()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Supporting documents</CardTitle>
        <CardDescription>Vaccination, insurance or other records. PDF, JPG, PNG or WebP, up to 10 MB.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {dog.documents?.length ? (
          <ul className="flex flex-col divide-y rounded-lg border">
            {dog.documents.map((document) => (
              <li key={document.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                <span>
                  <span className="font-medium">{document.fileName}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {KIND_LABEL[document.kind]} · {formatDateTime(document.uploadedAt)}
                  </span>
                </span>
                <span className="flex gap-2">
                  {document.previewUrl ? (
                    <Button variant="outline" size="sm" nativeButton={false} render={<a href={document.previewUrl} target="_blank" rel="noreferrer" />}>
                      View
                    </Button>
                  ) : null}
                  <Button variant="ghost" size="sm" disabled={pending} onClick={() => void remove(document.id)}>
                    Remove
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
        )}
        <Select items={Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))} value={kind} onValueChange={(value) => setKind((value as DogDocumentKind) ?? "vaccination")}>
          <SelectTrigger aria-label="Document type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(KIND_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DocumentField
          id={`dog-document-${dog.id}`}
          label="Add a document"
          description="The file stays in this browser session until the backend stores it."
          disabled={pending}
          onChosen={setChosen}
        />
        {failure ? <p className="text-sm text-destructive">{failure}</p> : null}
        <Button type="button" className="self-start" disabled={pending || !chosen} onClick={() => void upload()}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          Upload document
        </Button>
      </CardContent>
    </Card>
  )
}
