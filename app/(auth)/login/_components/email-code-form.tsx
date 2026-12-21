"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { showDevCode } from "@/components/auth/dev-code"
import { FormError } from "@/components/forms/form-error"
import { FormTextField } from "@/components/forms/form-text-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { requestSignInCode } from "@/lib/api/account-auth"
import { errorMessage } from "@/lib/api/errors"
import { emailOnlySchema, type EmailOnlyInput } from "@/lib/validation/auth"

type EmailCodeFormProps = { nextPath: string | null; initialEmail: string }

function verifyPath(email: string, nextPath: string | null) {
  const params = new URLSearchParams({ email })
  if (nextPath) params.set("next", nextPath)
  return `/login/verify?${params.toString()}`
}

export function EmailCodeForm({ nextPath, initialEmail }: EmailCodeFormProps) {
  const router = useRouter()
  const [failure, setFailure] = useState<string>()
  const form = useForm<EmailOnlyInput>({
    resolver: zodResolver(emailOnlySchema),
    defaultValues: { email: initialEmail },
  })

  async function onSubmit(values: EmailOnlyInput) {
    setFailure(undefined)
    try {
      const { devCode } = await requestSignInCode(values)
      showDevCode(devCode, "sign-in code")
      router.push(verifyPath(values.email.trim().toLowerCase(), nextPath))
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <FormError message={failure} />
        <FormTextField
          control={form.control}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          description="We'll email you a 6-digit code. No password needed."
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? <Spinner data-icon="inline-start" /> : null}
          Send code
        </Button>
      </FieldGroup>
    </form>
  )
}
