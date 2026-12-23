"use client"

import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"

import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { useApi } from "@/hooks/use-api"
import {
  getNotificationPreferences,
  listNotificationDeliveries,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
  type NotificationPreferences,
} from "@/lib/api/notifications"
import { errorMessage } from "@/lib/api/errors"
import { formatDateTime } from "@/lib/format"

export function NotificationsPage() {
  const inbox = useApi("notifications", () => listNotifications())
  const prefs = useApi("notification-preferences", getNotificationPreferences)
  const deliveries = useApi("notification-deliveries", listNotificationDeliveries)
  const [saving, setSaving] = useState(false)

  async function markRead(id: string) {
    try {
      await markNotificationRead(id)
      inbox.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  async function markAll() {
    try {
      await markAllNotificationsRead()
      inbox.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  async function savePrefs(next: NotificationPreferences) {
    setSaving(true)
    try {
      await updateNotificationPreferences(next)
      prefs.reload()
      toast.success("Notification preferences saved")
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Notifications" description="In-app updates and the email rules for this account." />
      <QueryState data={prefs.data} loading={prefs.loading} error={prefs.error} onRetry={prefs.reload}>
        {(current) => (
          <Card>
            <CardHeader>
              <CardTitle>Preferences</CardTitle>
              <CardDescription>Account and security emails still send when they are required to protect the account.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {(
                [
                  ["emailEnabled", "Email notifications"],
                  ["inAppEnabled", "In-app notifications"],
                  ["bookingUpdates", "Booking updates"],
                  ["paymentUpdates", "Payment updates"],
                  ["accountUpdates", "Account updates"],
                  ["operationalUpdates", "Operational updates"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between gap-3 text-sm">
                  {label}
                  <Switch
                    checked={current[key]}
                    disabled={saving}
                    onCheckedChange={(checked) => void savePrefs({ ...current, [key]: checked === true })}
                    aria-label={label}
                  />
                </label>
              ))}
            </CardContent>
          </Card>
        )}
      </QueryState>
      <QueryState data={inbox.data} loading={inbox.loading} error={inbox.error} onRetry={inbox.reload}>
        {(data) => (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle>History</CardTitle>
                <CardDescription>{data.unreadCount} unread</CardDescription>
              </div>
              <Button variant="outline" onClick={() => void markAll()} disabled={data.unreadCount === 0}>
                Mark all read
              </Button>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {data.items.length === 0 ? <p className="text-muted-foreground text-sm">No notifications yet.</p> : null}
              {data.items.map((item) => (
                <div key={item.id} className="flex flex-col gap-1 rounded-lg border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{item.title}</p>
                    {item.readAt ? null : <Badge>Unread</Badge>}
                  </div>
                  <p className="text-sm">{item.body}</p>
                  <p className="text-muted-foreground text-xs">{formatDateTime(item.createdAt)}</p>
                  <div className="flex flex-wrap gap-2">
                    {item.href ? (
                      <Button variant="outline" size="sm" nativeButton={false} render={<Link href={item.href} />}>
                        Open
                      </Button>
                    ) : null}
                    {item.readAt ? null : (
                      <Button variant="ghost" size="sm" onClick={() => void markRead(item.id)}>
                        Mark read
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </QueryState>
      <QueryState data={deliveries.data} loading={deliveries.loading} error={deliveries.error} onRetry={deliveries.reload}>
        {(rows) => (
          <Card>
            <CardHeader>
              <CardTitle>Delivery status</CardTitle>
              <CardDescription>Email is marked accepted only after the mail provider accepts the message.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {rows.length === 0 ? <p className="text-muted-foreground text-sm">No delivery records yet.</p> : null}
              {rows.slice(0, 20).map((row) => (
                <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                  <span>
                    {row.channel === "email" ? "Email" : "In-app"} · {row.status.replaceAll("_", " ")}
                  </span>
                  <span className="text-muted-foreground text-xs">{formatDateTime(row.created_at)}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </QueryState>
    </div>
  )
}
