"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { LinkIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { AuthCard } from "@/components/auth/auth-card"
import { EmptyState } from "@/components/shared/empty-state"
import { FormError } from "@/components/forms/form-error"
import { FormTextField } from "@/components/forms/form-text-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { resetPassword } from "@/lib/api/account-auth"
import { errorMessage } from "@/lib/api/errors"
import { setPasswordWithCodeSchema, type SetPasswordWithCodeInput } from "@/lib/validation/auth"

export function ResetPasswordForm({ email, code }: { email: string; code: string }) {
  const router = useRouter()
  const [failure, setFailure] = useState<string>()
  const form = useForm<SetPasswordWithCodeInput>({
    resolver: zodResolver(setPasswordWithCodeSchema),
    defaultValues: { email, code, password: "", confirmPassword: "" },
  })

  if (!email || !code) {
    return (
      <AuthCard title="Reset password">
        <EmptyState
          icon={LinkIcon}
          title="This link is incomplete"
          description="Open the link from your email again, or request a new one."
          action={
            <Button nativeButton={false} render={<Link href="/forgot-password" />}>
              Request a new link
            </Button>
          }
        />
      </AuthCard>
    )
  }

  async function onSubmit(values: SetPasswordWithCodeInput) {
    setFailure(undefined)
    try {
      const result = await resetPassword(values)
      toast.success("Password updated. Sign in with your new password.")
      router.replace(`/login?email=${encodeURIComponent(result.email)}`)
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }

  return (
    <AuthCard
      title="Set a new password"
      description={
        <>
          For <span className="font-medium text-foreground">{email}</span>
        </>
      }
      footer={
        <Link href="/forgot-password" className="underline-offset-3 hover:underline">
          Request a new link
        </Link>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <FormError message={failure} />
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
            Update password
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}
