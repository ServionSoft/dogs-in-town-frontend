import { ShieldXIcon } from "lucide-react"
import Link from "next/link"

import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"

export function Forbidden({ homeHref = "/" }: { homeHref?: string }) {
  return (
    <EmptyState
      icon={ShieldXIcon}
      title="You don't have access to this page"
      description="Your role doesn't include this area. If you think that's wrong, ask an admin to check your permissions."
      action={
        <Button variant="outline" nativeButton={false} render={<Link href={homeHref} />}>
          Go back
        </Button>
      }
    />
  )
}
