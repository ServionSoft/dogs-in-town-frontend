import { z } from "zod"

export const DOG_DOCUMENT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const
export const DOG_DOCUMENT_ACCEPT = ".pdf,image/jpeg,image/png,image/webp"
export const MAX_DOG_DOCUMENT_BYTES = 10 * 1024 * 1024

export const dogDocumentSchema = z.object({
  kind: z.enum(["vaccination", "insurance", "other"]),
  fileName: z.string().trim().min(1, "Choose a file.").max(180, "That file name is too long."),
  mimeType: z.enum(DOG_DOCUMENT_TYPES, "Use a PDF, JPG, PNG or WebP file."),
  sizeBytes: z.number().int().positive().max(MAX_DOG_DOCUMENT_BYTES, "Choose a file under 10 MB."),
  previewUrl: z.string().trim().max(2048).nullable(),
})

export type DogDocumentInput = z.input<typeof dogDocumentSchema>
