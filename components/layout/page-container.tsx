import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

export function PageContainer({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto flex min-w-0 max-w-6xl flex-col gap-8 px-4 py-10 [&>*]:min-w-0", className)}>{children}</div>
}
