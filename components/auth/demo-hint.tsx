import { FlaskConicalIcon } from "lucide-react"
import Link from "next/link"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { DEMO_PASSWORD } from "@/lib/mock/credentials"
import { DEMO_ACCOUNTS_PATH } from "@/lib/navigation"

/** Mock build only; remove with the mock layer. */
export function DemoHint() {
  return (
    <Alert>
      <FlaskConicalIcon />
      <AlertDescription>
        Demo: seeded accounts use the password <code className="font-mono">{DEMO_PASSWORD}</code>. Emails are
        listed on the{" "}
        <Link href={DEMO_ACCOUNTS_PATH} className="underline underline-offset-3">
          demo accounts page
        </Link>
        .
      </AlertDescription>
    </Alert>
  )
}
