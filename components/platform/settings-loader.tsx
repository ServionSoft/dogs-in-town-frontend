"use client"

import { useEffect, useState, type ReactNode } from "react"

import { apiGet } from "@/lib/api/http"
import { applyPublicSettings } from "@/lib/format"

type PublicSettings = {
  businessName: string
  logoUrl: string | null
  timezone: string
  locale: string
  currency: string
  maintenanceMode: boolean
  maintenanceMessage: string
}

export function SettingsLoader({ children }: { children: ReactNode }) {
  const [maintenance, setMaintenance] = useState<PublicSettings | null>(null)

  useEffect(() => {
    void apiGet<PublicSettings>("/api/v1/settings")
      .then((settings) => {
        applyPublicSettings(settings)
        if (settings.maintenanceMode && window.location.pathname.startsWith("/book")) {
          setMaintenance(settings)
        }
      })
      .catch(() => undefined)
  }, [])

  if (maintenance) {
    return (
      <main className="mx-auto flex min-h-svh max-w-lg flex-col justify-center gap-3 px-6">
        <h1 className="font-heading text-2xl font-semibold">Online booking is briefly unavailable</h1>
        <p className="text-sm text-muted-foreground">{maintenance.maintenanceMessage}</p>
      </main>
    )
  }

  return children
}
