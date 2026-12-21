import { WrenchIcon } from "lucide-react"
import type { Metadata } from "next"

import { StatusScreen } from "@/components/layout/status-screen"

export const metadata: Metadata = { title: "Back soon" }

export default function MaintenancePage() {
  return (
    <StatusScreen
      icon={WrenchIcon}
      title="Online booking is briefly unavailable"
      description="We're doing some maintenance and will be back shortly. Existing bookings are not affected."
    />
  )
}
