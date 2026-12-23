import { apiGet, apiRequest, apiSend } from "@/lib/api/http"
import type { DogFlag, Id, IntroStatus } from "@/lib/types"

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

export function getStaffDog(dogId: Id) {
  return apiGet<StaffDog>(`/api/v1/dogs/${dogId}/staff`)
}

export function setDogIntroStatus(dogId: Id, introStatus: string) {
  return apiSend<{ id: Id; introStatus: IntroStatus }>(`/api/v1/dogs/${dogId}/intro-status`, "POST", { introStatus })
}

export function addDogFlag(dogId: Id, type: string, label: string) {
  return apiSend<{ flags: DogFlag[] }>(`/api/v1/dogs/${dogId}/flags`, "POST", { type, label })
}

export function removeDogFlag(dogId: Id, type: string, label: string) {
  return apiRequest<{ flags: DogFlag[] }>(`/api/v1/dogs/${dogId}/flags`, {
    method: "DELETE",
    body: JSON.stringify({ type, label }),
  })
}
