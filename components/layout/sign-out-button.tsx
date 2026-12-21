"use client"

import { LogOutIcon } from "lucide-react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { signOut } from "@/lib/api/auth"
import { cn } from "@/lib/utils"

export function SignOutButton({ className }: { className?: string }) {
  const router = useRouter()

  return (
    <Button
      variant="ghost"
      className={cn("justify-start", className)}
      onClick={() => {
        signOut()
        router.push("/")
      }}
    >
      <LogOutIcon data-icon="inline-start" />
      Sign out
    </Button>
  )
}
