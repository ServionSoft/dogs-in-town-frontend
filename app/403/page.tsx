import { ShieldXIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { StatusScreen } from "@/components/layout/status-screen"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "No access" }

export default function ForbiddenPage() {
  return (
    <StatusScreen
      icon={ShieldXIcon}
      title="You don't have access to this page"
      description="Your account doesn't include this area. If you think that's wrong, contact the Dogs in Town team."
      action={
        <Button nativeButton={false} render={<Link href="/" />}>
          Go to the home page
        </Button>
      }
    />
  )
}
