"use client"

import { usePathname } from "next/navigation"

import { BackofficeBreadcrumb } from "@/components/layout/backoffice-breadcrumb"
import { BackofficeSidebar } from "@/components/layout/backoffice-sidebar"
import { NotificationBell } from "@/components/layout/notification-bell"
import { Forbidden } from "@/components/layout/forbidden"
import { LoginOnBehalfBanner } from "@/components/layout/login-on-behalf-banner"
import { RequireSession } from "@/components/layout/require-session"
import { SiteSwitcher } from "@/components/layout/site-switcher"
import { Separator } from "@/components/ui/separator"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { useSession } from "@/hooks/use-session"
import { capabilityForPath, homeForRole } from "@/lib/navigation"
import { can, isStaffRole } from "@/lib/permissions"
import type { Session } from "@/lib/types"

function isStaff(session: Session) {
  return isStaffRole(session.role)
}

export default function BackofficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireSession allow={isStaff}>
      <SidebarProvider>
        <BackofficeSidebar />
        <SidebarInset id="main" tabIndex={-1} className="min-w-0 overflow-x-hidden bg-muted/40">
          <LoginOnBehalfBanner />
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur print:hidden">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="h-4" />
            <BackofficeBreadcrumb />
            <div className="ml-auto flex items-center gap-2">
              <NotificationBell href="/staff/notifications" />
              <SiteSwitcher />
            </div>
          </header>
          <div className="flex-1 p-4 md:p-6 lg:p-8">
            <div className="mx-auto w-full min-w-0 max-w-7xl">
              <CapabilityGate>{children}</CapabilityGate>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </RequireSession>
  )
}

function CapabilityGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { session } = useSession()
  const capability = capabilityForPath(pathname)
  if (session && capability && !can(session.role, capability)) {
    return <Forbidden homeHref={homeForRole(session.role)} />
  }
  return children
}
