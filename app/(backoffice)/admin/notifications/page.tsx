import type { Metadata } from "next"

import { NotificationsAdminPage } from "./_components/notifications-admin-page"

export const metadata: Metadata = { title: "Notifications" }

export default function Page() {
  return <NotificationsAdminPage />
}
