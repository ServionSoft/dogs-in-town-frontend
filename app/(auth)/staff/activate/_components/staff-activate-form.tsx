"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { AuthCard } from "@/components/auth/auth-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { acceptStaffInvite } from "@/lib/api/account-auth"
import { errorMessage } from "@/lib/api/errors"
import { homeForRole } from "@/lib/navigation"

export function StaffActivateForm({ token }: { token: string }) {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string>()

  async function submit() {
    setPending(true)
    setFailure(undefined)
    try {
      const session = await acceptStaffInvite({ token, password, confirmPassword })
      router.replace(homeForRole(session.role))
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthCard title="Activate your staff account" description="Set a password to finish the invite.">
      {!token ? (
        <Alert variant="destructive">
          <AlertTitle>Invite link missing</AlertTitle>
          <AlertDescription>Open the activation link from your invite email.</AlertDescription>
        </Alert>
      ) : (
        <div className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="staff-password">Password</FieldLabel>
            <Input id="staff-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="staff-confirm">Confirm password</FieldLabel>
            <Input
              id="staff-confirm"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </Field>
          {failure ? (
            <Alert variant="destructive">
              <AlertTitle>Could not activate</AlertTitle>
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          ) : null}
          <Button disabled={pending || password.length < 8} onClick={() => void submit()}>
            {pending ? <Spinner data-icon="inline-start" /> : null}
            Activate account
          </Button>
        </div>
      )}
    </AuthCard>
  )
}
