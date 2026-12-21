import { SearchXIcon } from "lucide-react"
import Link from "next/link"

import { StatusScreen } from "@/components/layout/status-screen"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <StatusScreen
      icon={SearchXIcon}
      title="Page not found"
      description="The page you're looking for doesn't exist or has moved."
      action={
        <Button nativeButton={false} render={<Link href="/" />}>
          Go to the home page
        </Button>
      }
    />
  )
}
