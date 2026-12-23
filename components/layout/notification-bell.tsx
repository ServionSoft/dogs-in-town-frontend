"use client"

import { BellIcon } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { listNotifications } from "@/lib/api/notifications"

export function NotificationBell({ href }: { href: string }) {
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    let cancelled = false
    listNotifications({ page: 1 })
      .then((result) => {
        if (!cancelled) setUnread(result.unreadCount)
      })
      .catch(() => {
        if (!cancelled) setUnread(0)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative"
      nativeButton={false}
      render={<Link href={href} aria-label={unread ? `${unread} unread notifications` : "Notifications"} />}
    >
      <BellIcon />
      {unread > 0 ? (
        <span className="bg-primary text-primary-foreground absolute top-1 right-1 min-w-4 rounded-full px-1 text-[10px] leading-4">
          {unread > 9 ? "9+" : unread}
        </span>
      ) : null}
    </Button>
  )
}
