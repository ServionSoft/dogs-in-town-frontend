"use client"

import { AccountNav } from "@/components/layout/account-nav"
import { LoginOnBehalfBanner } from "@/components/layout/login-on-behalf-banner"
import { PublicFooter } from "@/components/layout/public-footer"
import { PublicHeader } from "@/components/layout/public-header"
import { RequireSession } from "@/components/layout/require-session"
import { WhatsAppButton } from "@/components/shared/whatsapp-button"
import { canActAsClient } from "@/lib/permissions"
import { VerifyEmailBanner } from "@/components/account/verify-email-banner"

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireSession allow={canActAsClient}>
      <div className="flex min-h-svh flex-col">
        <LoginOnBehalfBanner />
        <PublicHeader />
        <VerifyEmailBanner />
        <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-8 md:grid-cols-[13rem_1fr]">
          <aside className="min-w-0 max-w-full">
            <AccountNav />
          </aside>
          <main id="main" tabIndex={-1} className="min-w-0">{children}</main>
        </div>
        <PublicFooter />
        <WhatsAppButton />
      </div>
    </RequireSession>
  )
}
