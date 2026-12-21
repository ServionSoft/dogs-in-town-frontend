import { ApiError, forbidden, notFound, parseInput, request } from "@/lib/api/client"
import { effectiveClientId, requireSession } from "@/lib/api/guards"
import { getDb } from "@/lib/mock/db"
import type { Dog, DogDocument } from "@/lib/types"
import { dogProfileSchema, dogSchema, type DogInput, type DogProfileInput, type DogValues } from "@/lib/validation/dog"
import { dogDocumentSchema, type DogDocumentInput } from "@/lib/validation/dog-document"

export function listMyDogs() {
  return request(() => {
    const clientId = effectiveClientId(requireSession())
    return getDb().dogs.filter((dog) => dog.clientId === clientId)
  })
}

function insertDog(clientId: Dog["clientId"], data: DogValues, profile?: Omit<DogProfileInput, keyof DogInput>): Dog {
  const db = getDb()
  const dog: Dog = {
    id: `dog-${String(db.dogs.length + 1).padStart(3, "0")}`,
    clientId,
    ...data,
    medications: profile?.medications ?? "",
    fleaTreatment: profile?.fleaTreatment ?? "",
    vet: { clinic: profile?.vetClinic ?? "", phone: profile?.vetPhone ?? "" },
    haircutNotes: profile?.haircutNotes ?? "",
    photoUrl: profile?.photoUrl ?? null,
    documents: [],
    introStatus: "not_booked",
    flags: [],
  }
  db.dogs.push(dog)
  return dog
}

export function addDog(input: DogInput) {
  return request(() => {
    const clientId = effectiveClientId(requireSession())
    return insertDog(clientId, parseInput(dogSchema, input))
  })
}

export function createDog(input: DogProfileInput) {
  return request(() => {
    const clientId = effectiveClientId(requireSession())
    const data = parseInput(dogProfileSchema, input)
    return insertDog(clientId, data, data)
  })
}

/** Profile edits never change intro status or staff flags. */
export function updateDog(dogId: Dog["id"], input: DogProfileInput) {
  return request(() => {
    const clientId = effectiveClientId(requireSession())
    const data = parseInput(dogProfileSchema, input)
    const dog = getDb().dogs.find((candidate) => candidate.id === dogId)
    if (!dog) notFound("Dog")
    if (dog.clientId !== clientId) forbidden()
    dog.name = data.name
    dog.breed = data.breed
    dog.sex = data.sex
    dog.weightKg = data.weightKg
    dog.birthDate = data.birthDate
    dog.desexed = data.desexed
    dog.medications = data.medications
    dog.fleaTreatment = data.fleaTreatment
    dog.vet = { clinic: data.vetClinic, phone: data.vetPhone }
    dog.haircutNotes = data.haircutNotes
    dog.photoUrl = data.photoUrl
    return dog
  })
}

function ownedDog(dogId: Dog["id"]) {
  const clientId = effectiveClientId(requireSession())
  const dog = getDb().dogs.find((candidate) => candidate.id === dogId)
  if (!dog) notFound("Dog")
  if (dog.clientId !== clientId) forbidden()
  if (!dog.documents) dog.documents = []
  return dog
}

export function addDogDocument(dogId: Dog["id"], input: DogDocumentInput) {
  return request(() => {
    const dog = ownedDog(dogId)
    const data = parseInput(dogDocumentSchema, input)
    if (dog.documents.length >= 8) throw new ApiError("VALIDATION_ERROR", "You can keep up to 8 documents on a dog.")
    const document: DogDocument = {
      id: `doc-${dog.id}-${Date.now()}`,
      ...data,
      uploadedAt: new Date().toISOString(),
    }
    dog.documents.push(document)
    return document
  })
}

export function removeDogDocument(dogId: Dog["id"], documentId: DogDocument["id"]) {
  return request(() => {
    const dog = ownedDog(dogId)
    const before = dog.documents.length
    dog.documents = dog.documents.filter((document) => document.id !== documentId)
    if (dog.documents.length === before) notFound("Document")
    return { removed: true }
  })
}
