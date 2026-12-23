import { apiGet, apiSend } from "@/lib/api/http"
import type { Id, IsoDateTime, Paginated } from "@/lib/types"

export type AppNotification = {
  id: Id
  type: string
  category: "account" | "booking" | "payment" | "operational"
  title: string
  body: string
  href: string | null
  readAt: IsoDateTime | null
  createdAt: IsoDateTime
}

export type NotificationList = Paginated<AppNotification> & { unreadCount: number }

export type NotificationPreferences = {
  emailEnabled: boolean
  inAppEnabled: boolean
  bookingUpdates: boolean
  paymentUpdates: boolean
  accountUpdates: boolean
  operationalUpdates: boolean
}

export function listNotifications(options: { page?: number; unread?: boolean } = {}) {
  const params = new URLSearchParams()
  if (options.page) params.set("page", String(options.page))
  if (options.unread) params.set("unread", "true")
  const query = params.toString()
  return apiGet<NotificationList>(`/api/v1/notifications${query ? `?${query}` : ""}`)
}

export function markNotificationRead(id: Id) {
  return apiSend<{ id: Id; readAt: IsoDateTime }>(`/api/v1/notifications/${id}/read`, "POST")
}

export function markAllNotificationsRead() {
  return apiSend<{ updated: true }>("/api/v1/notifications/read-all", "POST")
}

export function getNotificationPreferences() {
  return apiGet<NotificationPreferences>("/api/v1/notifications/preferences")
}

export function updateNotificationPreferences(input: NotificationPreferences) {
  return apiSend<NotificationPreferences>("/api/v1/notifications/preferences", "PATCH", input)
}

export type NotificationDelivery = {
  id: Id
  channel: "email" | "in_app"
  status: "queued" | "accepted" | "failed" | "skipped" | "not_configured"
  attempts: number
  last_error: string | null
  created_at: IsoDateTime
}

export function listNotificationDeliveries() {
  return apiGet<NotificationDelivery[]>("/api/v1/notifications/deliveries")
}
