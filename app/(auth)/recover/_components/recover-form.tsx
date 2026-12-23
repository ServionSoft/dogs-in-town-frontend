"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { AuthCard } from "@/components/auth/auth-card"
import { FormError } from "@/components/forms/form-error"
import { FormTextField } from "@/components/forms/form-text-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { recoverAccount, requestAccountRecovery } from "@/lib/api/account-auth"
import { errorMessage } from "@/lib/api/errors"
import { emailOnlySchema, verifyCodeSchema, type EmailOnlyInput, type VerifyCodeInput } from "@/lib/validation/auth"

export function RecoverForm({ initialEmail }: { initialEmail: string }) {
  const router = useRouter()
  const [email, setEmail] = useState(initialEmail)
  const [failure, setFailure] = useState<string>()
  const requestForm = useForm<EmailOnlyInput>({
    resolver: zodResolver(emailOnlySchema),
    defaultValues: { email: initialEmail },
  })
  const recoverForm = useForm<VerifyCodeInput>({
    resolver: zodResolver(verifyCodeSchema),
    defaultValues: { email: initialEmail, code: "" },
  })

  async function requestCode(values: EmailOnlyInput) {
    setFailure(undefined)
    try {
      await requestAccountRecovery(values)
      const nextEmail = values.email.trim().toLowerCase()
      setEmail(nextEmail)
      recoverForm.setValue("email", nextEmail)
      toast.success("If that account is deactivated, a recovery code is on its way.")
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }

  async function recover(values: VerifyCodeInput) {
    setFailure(undefined)
    try {
      const result = await recoverAccount(values)
      toast.success("Account recovered. Sign in to continue.")
      router.replace(`/login?email=${encodeURIComponent(result.email)}`)
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }

  return (
    <AuthCard
      title="Recover your account"
      description="If your account was deactivated, we can send a recovery code to the email on file."
      footer={
        <Link href="/login" className="underline-offset-3 hover:underline">
          Back to sign in
        </Link>
      }
    >
      <div className="flex flex-col gap-6">
        <form onSubmit={requestForm.handleSubmit(requestCode)} noValidate>
          <FieldGroup>
            <FormError message={failure} />
            <FormTextField control={requestForm.control} name="email" label="Email" type="email" autoComplete="email" />
            <Button type="submit" disabled={requestForm.formState.isSubmitting}>
              {requestForm.formState.isSubmitting ? <Spinner data-icon="inline-start" /> : null}
              Send recovery code
            </Button>
          </FieldGroup>
        </form>
        {email ? (
          <form onSubmit={recoverForm.handleSubmit(recover)} noValidate>
            <FieldGroup>
              <FormTextField
                control={recoverForm.control}
                name="code"
                label="Recovery code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
              />
              <Button type="submit" variant="outline" disabled={recoverForm.formState.isSubmitting}>
                {recoverForm.formState.isSubmitting ? <Spinner data-icon="inline-start" /> : null}
                Recover account
              </Button>
            </FieldGroup>
          </form>
        ) : null}
      </div>
    </AuthCard>
  )
}
