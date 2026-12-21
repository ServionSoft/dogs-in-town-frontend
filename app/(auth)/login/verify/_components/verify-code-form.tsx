"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { AuthCard } from "@/components/auth/auth-card"
import { showDevCode } from "@/components/auth/dev-code"
import { useCompleteSignIn } from "@/components/auth/use-complete-sign-in"
import { useResendCooldown } from "@/components/auth/use-resend-cooldown"
import { FormError } from "@/components/forms/form-error"
import { FormTextField } from "@/components/forms/form-text-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { requestSignInCode, verifySignInCode } from "@/lib/api/account-auth"
import { errorMessage } from "@/lib/api/errors"
import { withNext } from "@/lib/navigation"
import { verifyCodeSchema, type VerifyCodeInput } from "@/lib/validation/auth"

type VerifyCodeFormProps = { email: string; nextPath: string | null }

export function VerifyCodeForm({ email, nextPath }: VerifyCodeFormProps) {
  const completeSignIn = useCompleteSignIn(nextPath)
  const cooldown = useResendCooldown()
  const [failure, setFailure] = useState<string>()
  const [resending, setResending] = useState(false)
  const form = useForm<VerifyCodeInput>({
    resolver: zodResolver(verifyCodeSchema),
    defaultValues: { email, code: "" },
  })

  async function onSubmit(values: VerifyCodeInput) {
    setFailure(undefined)
    try {
      completeSignIn(await verifySignInCode(values))
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }

  async function handleResend() {
    setResending(true)
    try {
      const { devCode } = await requestSignInCode({ email })
      showDevCode(devCode, "sign-in code")
      toast.success("If that email has an account, a new code is on its way.")
      cooldown.restart()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthCard
      title="Check your email"
      description={
        <>
          If <span className="font-medium text-foreground">{email}</span> has an account, we&apos;ve sent a
          6-digit code. It expires in 10 minutes.
        </>
      }
      footer={
        <Link href={withNext("/login", nextPath)} className="underline-offset-3 hover:underline">
          Use a different email or sign in with a password
        </Link>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <FormError message={failure} />
          <FormTextField
            control={form.control}
            name="code"
            label="Code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className="font-mono tracking-[0.5em]"
            autoFocus
          />
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? <Spinner data-icon="inline-start" /> : null}
            Verify and sign in
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={cooldown.remaining > 0 || resending}
            onClick={handleResend}
          >
            {resending ? <Spinner data-icon="inline-start" /> : null}
            {cooldown.remaining > 0 ? `Resend code in ${cooldown.remaining}s` : "Resend code"}
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}
