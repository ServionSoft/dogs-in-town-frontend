import { toast } from "sonner"

/** Stands in for the email inbox in the mock build. */
export function showDevCode(code: string | null, label = "code") {
  if (!code) return
  toast.info(`Demo only: your ${label} is ${code}`, { duration: 20_000 })
}
