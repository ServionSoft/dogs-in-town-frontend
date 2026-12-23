"use client"

import Link from "next/link"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useSession } from "@/hooks/use-session"

export function VerifyEmailBanner() {
  const { session } = useSession()
  if (!session || session.role !== "client" || session.emailVerified !== false) return null
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-4">
      <Alert>
        <AlertTitle>Verify your email</AlertTitle>
        <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span>Booking and purchases stay locked until this email address is verified.</span>
          <Button
            size="sm"
            nativeButton={false}
            render={<Link href={session.email ? `/register/verify?email=${encodeURIComponent(session.email)}` : "/account/profile"} />}
          >
            Enter code
          </Button>
        </AlertDescription>
      </Alert>
    </div>
  )
}
