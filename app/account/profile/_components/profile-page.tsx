"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { FormCheckboxField } from "@/components/forms/form-checkbox-field"
import { FormError } from "@/components/forms/form-error"
import { FormSelectField } from "@/components/forms/form-select-field"
import { FormTextField } from "@/components/forms/form-text-field"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { useApi } from "@/hooks/use-api"
import { changeMyPassword, deactivateMyAccount, listMySessions, revokeOtherSessions, updateMyProfile } from "@/lib/api/account-actions"
import { signOut } from "@/lib/api/auth"
import { listSites } from "@/lib/api/catalogue"
import { getMyAccount } from "@/lib/api/clients"
import { errorMessage } from "@/lib/api/errors"
import type { Client } from "@/lib/types"
import {
  changePasswordSchema,
  profileSchema,
  type ChangePasswordInput,
  type ProfileInput,
  type ProfileValues,
} from "@/lib/validation/account"

export function ProfilePage() {
  const account = useApi("my-account", getMyAccount)
  const sites = useApi("sites", listSites)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Profile" description="Your details, the address we use for transport, and your sign-in." />
      <QueryState data={account.data} loading={account.loading} error={account.error} onRetry={account.reload}>
        {(me) => (
          <QueryState data={sites.data} loading={sites.loading} error={sites.error} onRetry={sites.reload}>
            {(siteList) => <ProfileForm client={me.client} sites={siteList} onSaved={account.reload} />}
          </QueryState>
        )}
      </QueryState>
    </div>
  )
}

function ProfileForm({ client, sites, onSaved }: { client: Client; sites: { id: string; name: string }[]; onSaved: () => void }) {
  const [failure, setFailure] = useState<string>()
  const form = useForm<ProfileInput, unknown, ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: client.firstName,
      lastName: client.lastName,
      phone: client.phone,
      line1: client.address.line1,
      suburb: client.address.suburb,
      postcode: client.address.postcode,
      homeSiteId: client.homeSiteId,
      emergencyName: client.emergencyContact.name,
      emergencyPhone: client.emergencyContact.phone,
      marketingConsent: client.marketingConsent,
    },
  })

  async function save() {
    setFailure(undefined)
    try {
      await updateMyProfile(form.getValues())
      toast.success("Profile saved")
      onSaved()
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }

  return (
    <>
      <form onSubmit={form.handleSubmit(save)} noValidate className="flex flex-col gap-6">
        <FormError message={failure} />
        <Card>
          <CardHeader>
            <CardTitle>Your details</CardTitle>
            <CardDescription>Sign-in email: {client.email}</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormTextField control={form.control} name="firstName" label="First name" autoComplete="given-name" />
                <FormTextField control={form.control} name="lastName" label="Last name" autoComplete="family-name" />
              </div>
              <FormTextField control={form.control} name="phone" label="Mobile" type="tel" autoComplete="tel" />
              <FormSelectField
                control={form.control}
                name="homeSiteId"
                label="Usual location"
                options={sites.map((site) => ({ value: site.id, label: site.name }))}
              />
              <FormCheckboxField control={form.control} name="marketingConsent" label="Send me news and offers" />
            </FieldGroup>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Address</CardTitle>
            <CardDescription>Used to check whether the Doggy Bus can collect your dog.</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <FormTextField control={form.control} name="line1" label="Street address" autoComplete="address-line1" />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormTextField control={form.control} name="suburb" label="Suburb" autoComplete="address-level2" />
                <FormTextField control={form.control} name="postcode" label="Postcode" autoComplete="postal-code" inputMode="numeric" />
              </div>
            </FieldGroup>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Emergency contact</CardTitle>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormTextField control={form.control} name="emergencyName" label="Name" autoComplete="off" />
                <FormTextField control={form.control} name="emergencyPhone" label="Mobile" type="tel" autoComplete="off" />
              </div>
            </FieldGroup>
          </CardContent>
        </Card>
        <Button type="submit" className="self-start" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? <Spinner data-icon="inline-start" /> : null}
          Save profile
        </Button>
      </form>
      <PasswordCard />
      <SessionsCard />
      <DeactivateCard />
    </>
  )
}

function DeactivateCard() {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function deactivate() {
    setPending(true)
    try {
      await deactivateMyAccount()
      await signOut()
      toast.success("Account deactivated")
      router.replace("/recover")
    } catch (error) {
      toast.error(errorMessage(error))
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Deactivate account</CardTitle>
        <CardDescription>You can recover this account later with an email code.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="destructive" disabled={pending} onClick={() => void deactivate()}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          Deactivate account
        </Button>
      </CardContent>
    </Card>
  )
}

function SessionsCard() {
  const sessions = useApi("my-sessions", listMySessions)
  const [pending, setPending] = useState(false)

  async function revokeOthers() {
    setPending(true)
    try {
      await revokeOtherSessions()
      toast.success("Other sessions signed out")
      sessions.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sessions</CardTitle>
        <CardDescription>Devices signed in to this account. Tokens are never shown.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <QueryState data={sessions.data} loading={sessions.loading} error={sessions.error} onRetry={sessions.reload}>
          {(rows) => (
            <ul className="flex flex-col gap-2 text-sm">
              {rows.filter((row) => !row.revokedAt).map((row) => (
                <li key={row.id}>
                  {row.current ? "This device" : row.userAgent || "Unknown device"}
                  {row.ipAddress ? ` · ${row.ipAddress}` : ""}
                </li>
              ))}
            </ul>
          )}
        </QueryState>
        <Button type="button" variant="outline" className="self-start" disabled={pending} onClick={() => void revokeOthers()}>
          Sign out other devices
        </Button>
      </CardContent>
    </Card>
  )
}

function PasswordCard() {
  const [failure, setFailure] = useState<string>()
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  })

  async function save(values: ChangePasswordInput) {
    setFailure(undefined)
    try {
      await changeMyPassword(values)
      toast.success("Password updated. Sign in again.")
      form.reset()
      window.location.href = "/login"
    } catch (error) {
      setFailure(errorMessage(error))
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Password</CardTitle>
        <CardDescription>You can also sign in with an email code.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(save)} noValidate className="flex flex-col gap-4">
          <FormError message={failure} />
          <FormTextField control={form.control} name="currentPassword" label="Current password" type="password" autoComplete="current-password" />
          <FormTextField control={form.control} name="password" label="New password" type="password" autoComplete="new-password" />
          <FormTextField control={form.control} name="confirmPassword" label="Confirm new password" type="password" autoComplete="new-password" />
          <Button type="submit" variant="outline" className="self-start" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? <Spinner data-icon="inline-start" /> : null}
            Update password
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
