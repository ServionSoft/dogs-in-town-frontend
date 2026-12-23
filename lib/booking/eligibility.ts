import { ageInYears } from "@/lib/format"
import type { CatalogueRules, Dog, IsoDate, ServiceCategory } from "@/lib/types"

export type EligibilityStatus = "eligible" | "warning" | "blocked"

export type DogEligibility = { status: EligibilityStatus; reasons: string[] }

let rules: Pick<CatalogueRules, "groomingSeniorAge" | "groomingEntireMaleKg"> = {
  groomingSeniorAge: 10,
  groomingEntireMaleKg: 25,
}

export function setEligibilityRules(next: Pick<CatalogueRules, "groomingSeniorAge" | "groomingEntireMaleKg">) {
  rules = next
}

export function dogEligibility(category: ServiceCategory, dog: Dog, today: IsoDate): DogEligibility {
  const blocked: string[] = []
  const warnings: string[] = []

  if (category.newClientsOnly) {
    if (dog.introStatus === "passed") blocked.push(`${dog.name} has already completed the Intro Assessment.`)
    if (dog.introStatus === "booked") blocked.push(`${dog.name} already has an Intro Assessment booked.`)
  }
  if (category.requiresIntro) {
    if (dog.introStatus === "not_booked") blocked.push(`${dog.name} needs to complete the Intro Assessment first.`)
    if (dog.introStatus === "booked") blocked.push(`${dog.name}'s Intro Assessment is booked but not completed yet.`)
  }
  if (dog.introStatus === "not_suitable" && (category.requiresIntro || category.newClientsOnly)) {
    blocked.push(`${dog.name} isn't suited to group care. Please contact the team.`)
  }
  if (category.minWeightKg !== null && dog.weightKg <= category.minWeightKg) {
    blocked.push(`This service is for dogs over ${category.minWeightKg} kg. ${dog.name} is ${dog.weightKg} kg.`)
  }
  if (category.serviceLine === "grooming") {
    if (ageInYears(dog.birthDate, today) >= rules.groomingSeniorAge) {
      warnings.push(
        `${dog.name} is over ${rules.groomingSeniorAge}. Contact the team before the groom. You can still continue.`
      )
    }
    if (dog.sex === "male" && !dog.desexed && dog.weightKg > rules.groomingEntireMaleKg) {
      warnings.push(
        `${dog.name} is an entire male over ${rules.groomingEntireMaleKg} kg. Contact the team before the groom. You can still continue.`
      )
    }
  }
  dog.flags.forEach((flag) => warnings.push(`Staff will review: ${flag.label}.`))

  if (blocked.length > 0) return { status: "blocked", reasons: blocked }
  if (warnings.length > 0) return { status: "warning", reasons: warnings }
  return { status: "eligible", reasons: [] }
}
