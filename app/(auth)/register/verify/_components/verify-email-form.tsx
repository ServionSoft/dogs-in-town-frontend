"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { AuthCard } from "@/components/auth/auth-card"
import { useResendCooldown } from "@/components/auth/use-resend-cooldown"
import { FormError } from "@/components/forms/form-error"
import { FormTextField } from "@/components/forms/form-text-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { refreshSessionFromServer } from "@/lib/api/auth"
import { requestEmailVerification, verifyEmail } from "@/lib/api/account-auth"
import { errorMessage } from "@/lib/api/errors"
import { writeSession } from "@/lib/session"

const schema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code."),
})

export function VerifyEmailForm({ email }: { email: string }) {
  const router = useRouter()
  const cooldown = useResendCooldown()
  const [failure, setFailure] = useState<string>()
  const [resending, setResending] = useState(false)
  const form = useForm<{ code: string }>({
    resolver: zodResolver(schema),
    defaultValues: { code: "" },
  })

  async function onSubmit(values: { code: string }) {
    setFailure(undefined)
    try {
      await verifyEmail(values.code)
      writeSession(await refreshSessionFromServer())
      toast.success("Email verified")
      router.replace("/account")
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }

  async function handleResend() {
    setResending(true)
    try {
      const result = await requestEmailVerification()
      if (result.alreadyVerified) {
        writeSession(await refreshSessionFromServer())
        router.replace("/account")
        return
      }
      toast.success(result.emailQueued ? "A new code is on its way." : "Email delivery is not configured yet. Ask the shop to connect mail.")
      cooldown.restart()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthCard
      title="Verify your email"
      description={
        <>
          Enter the 6-digit code sent to <span className="font-medium text-foreground">{email}</span>. You can browse your account now, but booking and purchases wait until this email is verified.
        </>
      }
      footer={
        <Link href="/account" className="underline-offset-3 hover:underline">
          Continue to my account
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
            Verify email
          </Button>
          <Button type="button" variant="ghost" disabled={cooldown.remaining > 0 || resending} onClick={handleResend}>
            {resending ? <Spinner data-icon="inline-start" /> : null}
            {cooldown.remaining > 0 ? `Resend code in ${cooldown.remaining}s` : "Resend code"}
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}
