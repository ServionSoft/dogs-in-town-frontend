"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { MailCheckIcon } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { AuthCard } from "@/components/auth/auth-card"
import { FormError } from "@/components/forms/form-error"
import { FormTextField } from "@/components/forms/form-text-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { requestPasswordReset } from "@/lib/api/account-auth"
import { errorMessage } from "@/lib/api/errors"
import { emailOnlySchema, type EmailOnlyInput } from "@/lib/validation/auth"

type SentState = { email: string; devLink: string | null }

export function ForgotPasswordForm() {
  const [failure, setFailure] = useState<string>()
  const [sent, setSent] = useState<SentState | null>(null)
  const form = useForm<EmailOnlyInput>({
    resolver: zodResolver(emailOnlySchema),
    defaultValues: { email: "" },
  })

  async function onSubmit(values: EmailOnlyInput) {
    setFailure(undefined)
    try {
      const email = values.email.trim().toLowerCase()
      const { devCode } = await requestPasswordReset(values)
      const devLink = devCode ? `/reset-password?${new URLSearchParams({ email, code: devCode }).toString()}` : null
      setSent({ email, devLink })
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }

  const footer = (
    <Link href="/login" className="underline-offset-3 hover:underline">
      Back to sign in
    </Link>
  )

  if (sent) {
    return (
      <AuthCard title="Check your email" footer={footer}>
        <div className="flex flex-col gap-4">
          <Alert>
            <MailCheckIcon />
            <AlertTitle>Reset link sent</AlertTitle>
            <AlertDescription>
              If {sent.email} has an account, you&apos;ll get a link to reset your password. It expires in 10
              minutes.
            </AlertDescription>
          </Alert>
          {sent.devLink ? (
            <Button variant="outline" nativeButton={false} render={<Link href={sent.devLink} />}>
              Demo only: open the reset link
            </Button>
          ) : null}
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Forgot your password?"
      description="Enter your email and we'll send you a link to set a new one."
      footer={footer}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <FormError message={failure} />
          <FormTextField control={form.control} name="email" label="Email" type="email" autoComplete="email" />
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? <Spinner data-icon="inline-start" /> : null}
            Send reset link
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}
