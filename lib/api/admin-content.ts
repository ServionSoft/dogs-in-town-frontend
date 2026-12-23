import { ApiError, parseInput } from "@/lib/api/client"
import { apiGet, apiSend } from "@/lib/api/http"
import type { Id, IntakeQuestion, ServiceLine, TermsVersion } from "@/lib/types"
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

export function listIntakeQuestions() {
  return apiGet<IntakeQuestion[]>("/api/v1/admin/forms")
}

export function getTermsEditor() {
  return apiGet<{ currentVersion: string; versions: TermsVersion[] }>("/api/v1/admin/terms")
}

export function updateQuestion(questionId: Id, input: QuestionInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/forms/${questionId}`, "PATCH", parseInput(questionSchema, input))
}

export function addQuestion(serviceLine: ServiceLine, input: QuestionInput) {
  return apiSend<{ id: Id }>("/api/v1/admin/forms", "POST", { serviceLine, ...parseInput(questionSchema, input) })
}

export function saveCurrentTerms(input: TermsInput) {
  return apiSend<{ version: string }>("/api/v1/admin/terms/current", "PUT", parseInput(termsSchema, input))
}

export function publishTerms(input: PublishTermsInput) {
  return apiSend<{ version: string }>("/api/v1/admin/terms", "POST", parseInput(publishTermsSchema, input))
}

export function updateTransportZone(zoneId: Id, input: ZoneInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/transport-zones/${zoneId}`, "PATCH", parseInput(zoneSchema, input))
}

export function restoreSeedCatalogue() {
  throw new ApiError("FORBIDDEN", "Catalogue restore is a server seed operation and is not available from the admin screens.")
}
