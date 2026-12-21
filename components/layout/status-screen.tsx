import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Logo } from "@/components/shared/logo"
import { EmptyState } from "@/components/shared/empty-state"

type StatusScreenProps = {
  icon: LucideIcon
  title: string
  description: ReactNode
  action?: ReactNode
}

export function StatusScreen({ icon, title, description, action }: StatusScreenProps) {
  return (
    <div id="main" tabIndex={-1} className="flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <Logo />
      <EmptyState icon={icon} title={title} description={description} action={action} className="max-w-md" />
    </div>
  )
}
