"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { AuthCard } from "@/components/auth/auth-card"
import { useCompleteSignIn } from "@/components/auth/use-complete-sign-in"
import { FormError } from "@/components/forms/form-error"
import { FormSelectField } from "@/components/forms/form-select-field"
import { FormTextField } from "@/components/forms/form-text-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { useApi } from "@/hooks/use-api"
import { registerClient } from "@/lib/api/account-auth"
import { listSites } from "@/lib/api/catalogue"
import { errorCode, errorMessage } from "@/lib/api/errors"
import { withNext } from "@/lib/navigation"
import { registerSchema, type RegisterInput } from "@/lib/validation/auth"

export function RegisterForm({ nextPath }: { nextPath: string | null }) {
  const router = useRouter()
  const completeSignIn = useCompleteSignIn(nextPath)
  const sites = useApi("sites", listSites)
  const [failure, setFailure] = useState<string>()
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      homeSiteId: "",
      password: "",
      confirmPassword: "",
    },
  })

  async function onSubmit(values: RegisterInput) {
    setFailure(undefined)
    try {
      const session = await registerClient(values)
      if (session.emailVerified === false) {
        router.replace(`/register/verify?email=${encodeURIComponent(values.email.trim().toLowerCase())}`)
        return
      }
      completeSignIn(session)
    } catch (error) {
      if (errorCode(error) === "EXISTING_CLIENT") {
        toast.info(errorMessage(error))
        router.push(`/claim?email=${encodeURIComponent(values.email.trim().toLowerCase())}`)
        return
      }
      setFailure(errorMessage(error))
    }
  }

  const siteOptions = (sites.data ?? []).map((site) => ({ value: site.id, label: site.name }))

  return (
    <AuthCard
      title="Create an account"
      description="Book online, manage your dogs and keep track of packages and memberships."
      footer={
        <span>
          Already have an account?{" "}
          <Link href={withNext("/login", nextPath)} className="font-medium text-foreground underline-offset-3 hover:underline">
            Sign in
          </Link>
        </span>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          <FormError message={failure} />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormTextField control={form.control} name="firstName" label="First name" autoComplete="given-name" />
            <FormTextField control={form.control} name="lastName" label="Last name" autoComplete="family-name" />
          </div>
          <FormTextField
            control={form.control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            description="If you've visited us before, use the email you gave the shop."
          />
          <FormTextField
            control={form.control}
            name="phone"
            label="Mobile"
            type="tel"
            autoComplete="tel"
            placeholder="0412 345 678"
          />
          <FormSelectField
            control={form.control}
            name="homeSiteId"
            label="Usual location"
            options={siteOptions}
            placeholder={
              sites.error
                ? "Couldn't load locations. Reload the page."
                : sites.loading
                  ? "Loading locations…"
                  : "Choose a location"
            }
          />
          <FormTextField
            control={form.control}
            name="password"
            label="Password"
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
            Create account
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}
