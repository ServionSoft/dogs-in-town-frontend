"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { AuthCard } from "@/components/auth/auth-card"
import { showDevCode } from "@/components/auth/dev-code"
import { useResendCooldown } from "@/components/auth/use-resend-cooldown"
import { FormError } from "@/components/forms/form-error"
import { FormTextField } from "@/components/forms/form-text-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { claimAccount, requestClaimCode } from "@/lib/api/account-auth"
import { errorCode, errorMessage } from "@/lib/api/errors"
import {
  emailOnlySchema,
  setPasswordWithCodeSchema,
  type EmailOnlyInput,
  type SetPasswordWithCodeInput,
} from "@/lib/validation/auth"

const FOOTER = (
  <span>
    Already set up?{" "}
    <Link href="/login" className="font-medium text-foreground underline-offset-3 hover:underline">
      Sign in
    </Link>
  </span>
)

export function ClaimFlow({ initialEmail }: { initialEmail: string }) {
  const [claimEmail, setClaimEmail] = useState<string | null>(null)

  if (claimEmail) {
    return <SetPasswordStep email={claimEmail} onChangeEmail={() => setClaimEmail(null)} />
  }
  return <EmailStep initialEmail={initialEmail} onCodeSent={setClaimEmail} />
}

function EmailStep({ initialEmail, onCodeSent }: { initialEmail: string; onCodeSent: (email: string) => void }) {
  const [failure, setFailure] = useState<{ code: string; message: string } | null>(null)
  const form = useForm<EmailOnlyInput>({
    resolver: zodResolver(emailOnlySchema),
    defaultValues: { email: initialEmail },
  })

  async function onSubmit(values: EmailOnlyInput) {
    setFailure(null)
    try {
      const { devCode } = await requestClaimCode(values)
      showDevCode(devCode, "verification code")
      onCodeSent(values.email.trim().toLowerCase())
    } catch (error) {
      setFailure({ code: errorCode(error), message: errorMessage(error) })
    }
  }

  return (
    <AuthCard
      title="Claim your account"
      description="Your details and dogs are already on file from your visits. Verify your email to set a password and book online."
      footer={FOOTER}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <FormError message={failure?.message}>
            {failure?.code === "NO_CLIENT_RECORD" ? (
              <>
                {" "}
                <Link href="/register" className="font-medium underline">
                  Create an account
                </Link>
              </>
            ) : null}
            {failure?.code === "ALREADY_CLAIMED" ? (
              <>
                {" "}
                <Link href="/login" className="font-medium underline">
                  Sign in
                </Link>
              </>
            ) : null}
          </FormError>
          <FormTextField control={form.control} name="email" label="Email" type="email" autoComplete="email" />
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? <Spinner data-icon="inline-start" /> : null}
            Send verification code
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}

function SetPasswordStep({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) {
  const cooldown = useResendCooldown()
  const [failure, setFailure] = useState<string>()
  const [claimedName, setClaimedName] = useState<string | null>(null)
  const form = useForm<SetPasswordWithCodeInput>({
    resolver: zodResolver(setPasswordWithCodeSchema),
    defaultValues: { email, code: "", password: "", confirmPassword: "" },
  })

  async function onSubmit(values: SetPasswordWithCodeInput) {
    setFailure(undefined)
    try {
      const session = await claimAccount(values)
      toast.success("Account claimed")
      setClaimedName(session.displayName)
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }

  async function handleResend() {
    try {
      const { devCode } = await requestClaimCode({ email })
      showDevCode(devCode, "verification code")
      toast.success("A new code is on its way.")
      cooldown.restart()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  if (claimedName) {
    return (
      <AuthCard title="Account claimed" description={`${claimedName}, your account is ready. You can book and manage your dogs.`} footer={FOOTER}>
        <Button render={<Link href="/account" />} nativeButton={false}>
          Go to your account
        </Button>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Set your password"
      description={
        <>
          We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>.
        </>
      }
      footer={
        <button type="button" onClick={onChangeEmail} className="underline-offset-3 hover:underline">
          Use a different email
        </button>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <FormError message={failure} />
          <FormTextField
            control={form.control}
            name="code"
            label="Verification code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className="font-mono tracking-[0.5em]"
          />
          <FormTextField
            control={form.control}
            name="password"
            label="New password"
            type="password"
            autoComplete="new-password"
            description="At least 8 characters."
          />
          <FormTextField
            control={form.control}
            name="confirmPassword"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
          />
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? <Spinner data-icon="inline-start" /> : null}
            Claim account
          </Button>
          <Button type="button" variant="ghost" disabled={cooldown.remaining > 0} onClick={handleResend}>
            {cooldown.remaining > 0 ? `Resend code in ${cooldown.remaining}s` : "Resend code"}
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}
