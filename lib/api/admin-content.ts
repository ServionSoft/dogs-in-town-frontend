import { parseInput } from "@/lib/api/client"
import { apiGet, apiRequest, apiSend } from "@/lib/api/http"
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

export function createTransportZone(input: ZoneInput & { hubSiteId: Id }) {
  const parsed = parseInput(zoneSchema, input)
  return apiSend<{ id: Id }>("/api/v1/admin/transport-zones", "POST", {
    hubSiteId: input.hubSiteId,
    name: parsed.name,
    suburbs: parsed.suburbsText.split(/[\n,]/).map((part) => part.trim()).filter(Boolean),
    pickupWindow: parsed.pickupWindow,
    dropoffWindow: parsed.dropoffWindow,
  })
}

export function restoreSeedCatalogue() {
  return apiRequest<{ restored: true }>("/api/v1/admin/catalogue/restore", { method: "POST" }, true, 60_000)
}
