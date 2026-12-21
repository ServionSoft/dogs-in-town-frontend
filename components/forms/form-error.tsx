import { CircleAlertIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"

export function FormError({ message, children }: { message: string | undefined; children?: ReactNode }) {
  if (!message) return null
  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertDescription>
        {message}
        {children}
      </AlertDescription>
    </Alert>
  )
}
