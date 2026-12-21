import { PublicFooter } from "@/components/layout/public-footer"
import { PublicHeader } from "@/components/layout/public-header"
import { WhatsAppButton } from "@/components/shared/whatsapp-button"

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <PublicHeader />
      <main id="main" tabIndex={-1} className="flex-1">{children}</main>
      <PublicFooter />
      <WhatsAppButton />
    </div>
  )
}
