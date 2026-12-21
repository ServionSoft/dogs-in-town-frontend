import { notFound, parseInput, request } from "@/lib/api/client"
import { assertSiteAccess, requireCapability } from "@/lib/api/guards"
import { getDb } from "@/lib/mock/db"
import type { DogFlag, Id, IntroStatus } from "@/lib/types"
import { dogFlagSchema, introStatusSchema } from "@/lib/validation/staff-ops"

export type StaffDog = {
  id: Id
  clientId: Id
  clientName: string
  name: string
  breed: string
  sex: string
  weightKg: number
  birthDate: string
  desexed: boolean
  medications: string
  fleaTreatment: string
  vetClinic: string
  vetPhone: string
  haircutNotes: string
  photoUrl: string | null
  introStatus: IntroStatus
  flags: DogFlag[]
  groomHistory: { id: Id; startAt: string; categoryName: string; notes: string }[]
}

function openDog(dogId: Id) {
  const session = requireCapability("clients.view")
  const db = getDb()
  const dog = db.dogs.find((candidate) => candidate.id === dogId)
  if (!dog) notFound("Dog")
  const client = db.clients.find((candidate) => candidate.id === dog.clientId)
  if (!client) notFound("Client")
  assertSiteAccess(session, client.homeSiteId)
  return { db, dog, client }
}

export function getStaffDog(dogId: Id) {
  return request((): StaffDog => {
    const { db, dog, client } = openDog(dogId)
    const groomingIds = new Set(db.categories.filter((category) => category.serviceLine === "grooming").map((category) => category.id))
    return {
      id: dog.id,
      clientId: client.id,
      clientName: `${client.firstName} ${client.lastName}`,
      name: dog.name,
      breed: dog.breed,
      sex: dog.sex,
      weightKg: dog.weightKg,
      birthDate: dog.birthDate,
      desexed: dog.desexed,
      medications: dog.medications,
      fleaTreatment: dog.fleaTreatment,
      vetClinic: dog.vet.clinic,
      vetPhone: dog.vet.phone,
      haircutNotes: dog.haircutNotes,
      photoUrl: dog.photoUrl,
      introStatus: dog.introStatus,
      flags: dog.flags,
      groomHistory: db.bookings
        .filter((booking) => booking.dogId === dog.id && groomingIds.has(booking.categoryId))
        .sort((a, b) => b.startAt.localeCompare(a.startAt))
        .slice(0, 12)
        .map((booking) => ({
          id: booking.id,
          startAt: booking.startAt,
          categoryName: db.categories.find((category) => category.id === booking.categoryId)?.name ?? "Grooming",
          notes: booking.groomNotes,
        })),
    }
  })
}

export function setDogIntroStatus(dogId: Id, introStatus: string) {
  return request(() => {
    const { dog } = openDog(dogId)
    const data = parseInput(introStatusSchema, { introStatus })
    dog.introStatus = data.introStatus
    return { id: dog.id, introStatus: dog.introStatus }
  })
}

export function addDogFlag(dogId: Id, type: string, label: string) {
  return request(() => {
    const { dog } = openDog(dogId)
    const data = parseInput(dogFlagSchema, { type, label })
    if (!dog.flags.some((flag) => flag.type === data.type && flag.label.toLowerCase() === data.label.toLowerCase())) {
      dog.flags.push({ type: data.type, label: data.label })
    }
    return { flags: dog.flags }
  })
}

export function removeDogFlag(dogId: Id, type: string, label: string) {
  return request(() => {
    const { dog } = openDog(dogId)
    const data = parseInput(dogFlagSchema, { type, label })
    dog.flags = dog.flags.filter((flag) => !(flag.type === data.type && flag.label === data.label))
    return { flags: dog.flags }
  })
}
