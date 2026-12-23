import { apiGet, apiRequest, apiSend } from "@/lib/api/http"
import type { Dog, DogDocument } from "@/lib/types"
import type { DogInput, DogProfileInput } from "@/lib/validation/dog"
import type { DogDocumentInput } from "@/lib/validation/dog-document"

export function listMyDogs() {
  return apiGet<Dog[]>("/api/v1/dogs")
}

export function addDog(input: DogInput) {
  return apiSend<Dog>("/api/v1/dogs", "POST", input)
}

export function createDog(input: DogProfileInput) {
  return apiSend<Dog>("/api/v1/dogs", "POST", input)
}

export function updateDog(dogId: Dog["id"], input: DogProfileInput) {
  return apiSend<Dog>(`/api/v1/dogs/${dogId}`, "PATCH", input)
}

export function uploadDogPhoto(dogId: Dog["id"], file: File) {
  const body = new FormData()
  body.set("file", file)
  return apiRequest<{ id: string; url: string }>(`/api/v1/files/dogs/${dogId}/photo`, { method: "POST", body })
}

export async function addDogDocument(dogId: Dog["id"], input: DogDocumentInput & { file?: File }) {
  if (input.file) {
    const body = new FormData()
    body.set("file", input.file)
    body.set("kind", input.kind)
    return apiRequest<DogDocument>(`/api/v1/files/dogs/${dogId}/documents`, { method: "POST", body })
  }
  throw new Error("Choose a file to upload.")
}

export function removeDogDocument(dogId: Dog["id"], documentId: DogDocument["id"]) {
  return apiSend<{ removed: true }>(`/api/v1/files/dogs/${dogId}/documents/${documentId}`, "DELETE")
}
