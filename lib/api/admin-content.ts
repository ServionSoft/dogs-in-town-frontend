import { ApiError, notFound, parseInput, request } from "@/lib/api/client"
import { beginAdmin, commitAdmin } from "@/lib/api/admin-save"
import { getDb, resetCatalogue } from "@/lib/mock/db"
import type { Id, ServiceLine } from "@/lib/types"
import {
  publishTermsSchema,
  questionSchema,
  termsSchema,
  zoneSchema,
  type PublishTermsInput,
  type QuestionInput,
  type TermsInput,
  type ZoneInput,
} from "@/lib/validation/admin"

function fail(message: string): never {
  throw new ApiError("VALIDATION_ERROR", message)
}

function optionsFrom(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

export function listIntakeQuestions() {
  return request(() => {
    beginAdmin("catalogue.manage")
    return getDb().intakeQuestions
  })
}

export function getTermsEditor() {
  return request(() => {
    beginAdmin("catalogue.manage")
    const db = getDb()
    return { currentVersion: db.currentTermsVersion, versions: db.termsVersions }
  })
}

export function updateQuestion(questionId: Id, input: QuestionInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(questionSchema, input)
    const question = getDb().intakeQuestions.find((candidate) => candidate.id === questionId)
    if (!question) notFound("Question")
    const options = optionsFrom(data.optionsText)
    if (data.kind === "select" && options.length < 2) fail("A choice question needs at least two options.")
    question.label = data.label
    question.kind = data.kind
    question.required = data.required
    question.options = data.kind === "select" ? options : []
    question.description = data.description
    question.perBooking = data.perBooking
    question.hidden = data.hidden
    commitAdmin(session, "catalogue.update", "form", question.id, `Updated the question "${question.label}".`)
    return { id: question.id }
  })
}

export function addQuestion(serviceLine: ServiceLine, input: QuestionInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(questionSchema, input)
    const db = getDb()
    const options = optionsFrom(data.optionsText)
    if (data.kind === "select" && options.length < 2) fail("A choice question needs at least two options.")
    const questionKey = `custom-${db.intakeQuestions.length + 1}`
    const sortOrder = db.intakeQuestions.filter((question) => question.serviceLine === serviceLine).length + 1
    const question = {
      id: `${serviceLine}:${questionKey}`,
      serviceLine,
      questionKey,
      label: data.label,
      kind: data.kind,
      required: data.required,
      options: data.kind === "select" ? options : [],
      description: data.description,
      perBooking: data.perBooking,
      hidden: data.hidden,
      sortOrder,
    }
    db.intakeQuestions.push(question)
    commitAdmin(session, "catalogue.update", "form", question.id, `Added the question "${question.label}".`)
    return { id: question.id }
  })
}

function paragraphsFrom(text: string) {
  const paragraphs = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (paragraphs.length === 0) fail("Add at least one paragraph.")
  return paragraphs
}

export function saveCurrentTerms(input: TermsInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(termsSchema, input)
    const db = getDb()
    const current = db.termsVersions.find((version) => version.version === db.currentTermsVersion)
    if (!current) notFound("Terms")
    current.paragraphs = paragraphsFrom(data.paragraphsText)
    commitAdmin(session, "catalogue.update", "terms", current.version, `Updated terms ${current.version}.`)
    return { version: current.version }
  })
}

export function publishTerms(input: PublishTermsInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(publishTermsSchema, input)
    const db = getDb()
    if (db.termsVersions.some((version) => version.version === data.version)) {
      fail("That version already exists. Choose a new version.")
    }
    const published = {
      version: data.version,
      paragraphs: paragraphsFrom(data.paragraphsText),
      publishedAt: new Date().toISOString(),
    }
    db.termsVersions.unshift(published)
    db.currentTermsVersion = published.version
    commitAdmin(session, "catalogue.update", "terms", published.version, `Published terms ${published.version}.`)
    return { version: published.version }
  })
}

export function updateTransportZone(zoneId: Id, input: ZoneInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(zoneSchema, input)
    const zone = getDb().transportZones.find((candidate) => candidate.id === zoneId)
    if (!zone) notFound("Transport zone")
    zone.name = data.name
    zone.suburbs = [
      ...new Set(
        data.suburbsText
          .split(/[\n,]/)
          .map((part) => part.trim())
          .filter(Boolean)
      ),
    ]
    commitAdmin(session, "catalogue.update", "transport_zone", zone.id, `Updated transport zone ${zone.name}.`)
    return { id: zone.id }
  })
}

export function restoreSeedCatalogue() {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    resetCatalogue()
    commitAdmin(session, "catalogue.update", "catalogue", "catalogue", "Restored the seeded catalogue.")
    return { restored: true }
  })
}
