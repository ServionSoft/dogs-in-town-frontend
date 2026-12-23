import { z } from "zod"

import type { Dog, Id, IntakeQuestion, ServiceCategory } from "@/lib/types"

type BookingHistory = {
  clientId: Id
  dogId: Id | null
  categoryId: Id
  createdAt: string
  formAnswers: Record<string, string>
}

type FormDb = {
  categories: Pick<ServiceCategory, "id" | "serviceLine">[]
  bookings: BookingHistory[]
  intakeQuestions: IntakeQuestion[]
}

export type QuestionKind = IntakeQuestion["kind"]

function prefill(question: IntakeQuestion, dog: Dog) {
  if (question.id === "boarding:medications") return dog.medications || "None"
  if (question.questionKey === "medications") return dog.medications
  if (question.questionKey === "haircut") return dog.haircutNotes
  if (question.questionKey === "vet") return [dog.vet.clinic, dog.vet.phone].filter(Boolean).join(", ")
  if (question.questionKey === "rupert") return "No"
  return ""
}

/** A question ready to render: prefilled and keyed per dog. */
export type FormField = {
  key: string
  label: string
  kind: QuestionKind
  required: boolean
  options: string[]
  description: string | null
  defaultValue: string
}

export type FormSection = { title: string; dogId: string | null; fields: FormField[] }

/** Answers keyed by question label, as stored on bookings. */
type LabelAnswers = Record<string, string>

export type PreviousAnswers = { byDog: Record<Id, LabelAnswers>; latest: LabelAnswers }

/** Most recent answers for this service line, so returning clients don't retype them. */
export function previousAnswers(db: FormDb, clientId: Id, serviceLine: ServiceCategory["serviceLine"]): PreviousAnswers {
  const lineCategoryIds = new Set(
    db.categories.filter((category) => category.serviceLine === serviceLine).map((category) => category.id)
  )
  const past = db.bookings
    .filter(
      (booking) =>
        booking.clientId === clientId &&
        lineCategoryIds.has(booking.categoryId) &&
        Object.keys(booking.formAnswers).length > 0
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const byDog: Record<Id, LabelAnswers> = {}
  past.forEach((booking) => {
    if (booking.dogId && !byDog[booking.dogId]) byDog[booking.dogId] = booking.formAnswers
  })
  return { byDog, latest: past[0]?.formAnswers ?? {} }
}

const BOOKING_SCOPE = "booking"

/** `__` rather than `.` so react-hook-form treats each key as a flat field. */
function fieldKey(scope: string, questionId: string) {
  return `${scope}__${questionId}`
}

function toField(
  question: IntakeQuestion,
  scope: string,
  dog: Dog | null,
  saved: Record<string, string>,
  previous: LabelAnswers
): FormField {
  const key = fieldKey(scope, question.questionKey)
  const last = previous[question.label] ?? ""
  const reusable = question.kind === "select" ? question.options.includes(last) : last !== ""
  return {
    key,
    label: question.label,
    kind: question.kind,
    required: question.required,
    options: question.options,
    description: question.description || null,
    defaultValue: saved[key] ?? (reusable ? last : dog ? prefill(question, dog) : ""),
  }
}

const NO_PREVIOUS: PreviousAnswers = { byDog: {}, latest: {} }

export function formSectionsFor(
  category: ServiceCategory,
  dogs: Dog[],
  saved: Record<string, string>,
  previous: PreviousAnswers = NO_PREVIOUS
): FormSection[] {
  const questions = (category as ServiceCategory & { intakeQuestions?: IntakeQuestion[] }).intakeQuestions ?? []
  const shared = questions.filter((question) => question.perBooking)
  const perDog = questions.filter((question) => !question.perBooking)
  const sections: FormSection[] = []
  if (shared.length > 0) {
    sections.push({
      title: "About the booking",
      dogId: null,
      fields: shared.map((question) => toField(question, BOOKING_SCOPE, null, saved, previous.latest)),
    })
  }
  if (perDog.length > 0) {
    dogs.forEach((dog) =>
      sections.push({
        title: dog.name,
        dogId: dog.id,
        fields: perDog.map((question) => toField(question, dog.id, dog, saved, previous.byDog[dog.id] ?? {})),
      })
    )
  }
  return sections
}

export function formAnswersSchema(sections: FormSection[]) {
  const shape: Record<string, z.ZodString> = {}
  sections.flatMap((section) => section.fields).forEach((field) => {
    const value = z.string().trim().max(1000, "Keep this under 1000 characters.")
    shape[field.key] = field.required ? value.min(1, `${field.label} is required.`) : value
  })
  return z.object(shape)
}

/** Answers stored on one dog's booking, keyed by question label as Acuity forms are. */
export function answersForDog(sections: FormSection[], answers: Record<string, string>, dogId: string | null) {
  const result: Record<string, string> = {}
  sections
    .filter((section) => section.dogId === null || section.dogId === dogId)
    .flatMap((section) => section.fields)
    .forEach((field) => {
      const value = answers[field.key]?.trim()
      if (value) result[field.label] = value
    })
  return result
}
