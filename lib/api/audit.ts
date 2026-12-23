export type AuditInput = {
  action: string
  entityType: string
  entityId: string
  summary: string
}

export function recordAudit(_session: unknown, _input: AuditInput) {
  return
}
