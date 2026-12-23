"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useState } from "react"
import { useForm, useWatch } from "react-hook-form"

import { useCompleteSignIn } from "@/components/auth/use-complete-sign-in"
import { FormError } from "@/components/forms/form-error"
import { FormTextField } from "@/components/forms/form-text-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { signInWithPassword } from "@/lib/api/account-auth"
import { errorCode, errorMessage } from "@/lib/api/errors"
import { passwordSignInSchema, type PasswordSignInInput } from "@/lib/validation/auth"

type PasswordFormProps = { nextPath: string | null; initialEmail: string }

export function PasswordForm({ nextPath, initialEmail }: PasswordFormProps) {
  const completeSignIn = useCompleteSignIn(nextPath)
  const [failure, setFailure] = useState<{ code: string; message: string } | null>(null)
  const form = useForm<PasswordSignInInput>({
    resolver: zodResolver(passwordSignInSchema),
    defaultValues: { email: initialEmail, password: "" },
  })

  async function onSubmit(values: PasswordSignInInput) {
    setFailure(null)
    try {
      completeSignIn(await signInWithPassword(values))
    } catch (error) {
      setFailure({ code: errorCode(error), message: errorMessage(error) })
    }
  }

  const email = useWatch({ control: form.control, name: "email" })

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <FormError message={failure?.message}>
          {failure?.code === "ACCOUNT_NOT_CLAIMED" ? (
            <>
              {" "}
              <Link href={`/claim?email=${encodeURIComponent(email)}`} className="font-medium underline">
                Claim your account
              </Link>
            </>
          ) : null}
          {failure?.code === "ACCOUNT_DISABLED" ? (
            <>
              {" "}
              <Link href={`/recover?email=${encodeURIComponent(email)}`} className="font-medium underline">
                Recover this account
              </Link>
            </>
          ) : null}
        </FormError>
        <FormTextField control={form.control} name="email" label="Email" type="email" autoComplete="email" />
        <FormTextField
          control={form.control}
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          labelAction={
            <Link href="/forgot-password" className="text-sm text-muted-foreground underline-offset-3 hover:underline">
              Forgot password?
            </Link>
          }
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? <Spinner data-icon="inline-start" /> : null}
          Sign in
        </Button>
      </FieldGroup>
    </form>
  )
}
