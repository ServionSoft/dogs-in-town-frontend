import { apiGet, apiSend, apiUpload } from "@/lib/api/http"
import type { Paginated } from "@/lib/types"

export type PlatformSettings = {
  businessName: string
  legalName: string
  logoPath: string | null
  contactEmail: string
  contactPhone: string
  address: string
  website: string
  description: string
  timezone: string
  currency: string
  locale: string
  dateFormat: string
  timeFormat: string
  language: string
  taxRateBps: number
  taxDisplayMode: "inclusive" | "exclusive"
  maintenanceMode: boolean
  maintenanceMessage: string
  loginMaxAttempts: number
  loginLockoutMinutes: number
  loginIpMaxAttempts: number
  fileRetentionDays: number
  bookingReminderHours: number
  expiryReminderDays: number
}

export function getAdminSettings() {
  return apiGet<PlatformSettings>("/api/v1/admin/settings")
}

export function saveAdminSettings(input: PlatformSettings) {
  return apiSend<PlatformSettings>("/api/v1/admin/settings", "PUT", input)
}

export function uploadAdminLogo(file: File) {
  return apiUpload<{ logoPath: string; logoUrl: string }>("/api/v1/admin/settings/logo", file)
}

export function getEmailStatus() {
  return apiGet<{
    configured: boolean
    provider: string
    smtp: { configured: boolean; host: string | null; port: number | null; secure: boolean; from: string | null; userConfigured: boolean }
    resend: { configured: boolean }
    secretsManagedBy: string
    guidance: string
    recent: { id: string; status: string; provider: string | null; attempts: number; lastError: string | null; subject: string | null; createdAt: string }[]
  }>("/api/v1/admin/email")
}

export function sendTestEmail(to: string) {
  return apiSend<{ accepted: boolean; transport: string; deliveredToMailbox: boolean }>("/api/v1/admin/email/test", "POST", { to })
}

export type EmailTemplate = {
  id: string
  name: string
  category: string
  subject: string
  bodyText: string
  enabled: boolean
  requiredVariables: string[]
  version: number
  updatedAt: string
}

export function listEmailTemplates() {
  return apiGet<EmailTemplate[]>("/api/v1/admin/email/templates")
}

export function saveEmailTemplate(id: string, input: { subject: string; bodyText: string; enabled: boolean }) {
  return apiSend<{ id: string; version: number }>(`/api/v1/admin/email/templates/${id}`, "PUT", input)
}

export function previewEmailTemplate(id: string, values: Record<string, string>) {
  return apiSend<{ subject: string; text: string; html: string }>(`/api/v1/admin/email/templates/${id}/preview`, "POST", { values })
}

export function listNotificationDeliveries(options: { status?: string; category?: string; page?: number } = {}) {
  const params = new URLSearchParams()
  if (options.status) params.set("status", options.status)
  if (options.category) params.set("category", options.category)
  if (options.page) params.set("page", String(options.page))
  const query = params.toString()
  return apiGet<Paginated<{
    id: string
    status: string
    channel: string
    category: string | null
    type: string | null
    title: string | null
    recipientKind: string
    recipientId: string | null
    attempts: number
    lastError: string | null
    provider: string | null
    createdAt: string
    updatedAt: string
  }>>(`/api/v1/admin/notifications/deliveries${query ? `?${query}` : ""}`)
}

export function retryDelivery(id: string) {
  return apiSend<{ id: string; accepted: boolean }>(`/api/v1/admin/notifications/deliveries/${id}/retry`, "POST")
}

export function retryFailedDeliveries() {
  return apiSend<{ attempted: number; accepted: number }>("/api/v1/admin/notifications/deliveries/retry-failed", "POST", { confirm: true })
}

export function getSecurityConsole() {
  return apiGet<{
    sessions: { id: string; email: string | null; name: string | null; userAgent: string | null; ipAddress: string | null; createdAt: string; lastSeenAt: string; expiresAt: string }[]
    attempts: { id: string; email: string; ipAddress: string | null; success: boolean; failureReason: string | null; createdAt: string }[]
    lockouts: { email: string; lockedUntil: string; failedCount: number; lastFailedAt: string | null }[]
    events: { id: string; actorId: string; actorRole: string; action: string; summary: string; createdAt: string }[]
  }>("/api/v1/admin/security")
}

export function revokeAdminSession(id: string) {
  return apiSend<{ revoked: boolean }>(`/api/v1/admin/security/sessions/${id}/revoke`, "POST")
}

export function unlockAccount(email: string) {
  return apiSend<{ unlocked: boolean }>("/api/v1/admin/security/lockouts/unlock", "POST", { email })
}

export function listAdminFiles(options: { query?: string; kind?: string; deleted?: boolean; page?: number } = {}) {
  const params = new URLSearchParams()
  if (options.query) params.set("query", options.query)
  if (options.kind) params.set("kind", options.kind)
  if (options.deleted) params.set("deleted", "true")
  if (options.page) params.set("page", String(options.page))
  const query = params.toString()
  return apiGet<Paginated<{
    id: string
    fileName: string
    mimeType: string
    sizeBytes: number
    kind: string
    bucket: string
    ownerName: string | null
    dogName: string | null
    createdAt: string
    deletedAt: string | null
    purgedAt: string | null
    status: string
  }> & { usage: { files: number; bytes: number }; retentionDays: number }>(`/api/v1/admin/files${query ? `?${query}` : ""}`)
}

export function listOrphanFiles() {
  return apiGet<{ id: string; fileName: string; kind: string; bucket: string; createdAt: string }[]>("/api/v1/admin/files/orphans")
}

export function softDeleteFile(id: string) {
  return apiSend<{ deleted: boolean }>(`/api/v1/admin/files/${id}/delete`, "POST")
}

export function purgeFile(id: string) {
  return apiSend<{ purged: boolean }>(`/api/v1/admin/files/${id}/purge`, "POST", { confirm: true })
}

export function listJobs() {
  return apiGet<{
    name: string
    description: string
    schedule: string
    lastRunAt: string | null
    lastSuccessAt: string | null
    lastFailureAt: string | null
    lastError: string | null
    lastDurationMs: number | null
    running: boolean
    nextRunAt: string | null
  }[]>("/api/v1/admin/jobs")
}

export function listJobHistory(name: string) {
  return apiGet<{ id: string; status: string; trigger: string; startedAt: string; finishedAt: string | null; durationMs: number | null; errorSummary: string | null }[]>(`/api/v1/admin/jobs/${name}/history`)
}

export function runJob(name: string) {
  return apiSend<{ ran: boolean; name: string }>(`/api/v1/admin/jobs/${name}/run`, "POST")
}

export function getSystemHealth() {
  return apiGet<{ items: { component: string; status: string; detail: string }[]; checkedAt: string }>("/api/v1/admin/health")
}

export function getRoleCatalog() {
  return apiGet<{ roles: { slug: string; label: string; is_system: boolean; all_sites: boolean }[]; capabilities: string[] }>("/api/v1/admin/roles/catalog")
}

export function createCustomRole(input: { slug: string; label: string; capabilities: string[] }) {
  return apiSend<{ slug: string }>("/api/v1/admin/roles/custom", "POST", input)
}

export function resendStaffInvite(id: string) {
  return apiSend<{ emailQueued: boolean; emailStatus: string }>(`/api/v1/admin/staff/${id}/invite/resend`, "POST")
}
