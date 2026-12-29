"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField } from "@/components/backoffice/labelled-field"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useApi } from "@/hooks/use-api"
import { getAdminSettings, saveAdminSettings, uploadAdminLogo, type PlatformSettings } from "@/lib/api/admin-platform"
import { errorMessage } from "@/lib/api/errors"

export function SettingsPage() {
  const settings = useApi("admin-settings", getAdminSettings)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="General settings" description="Business identity, regional formats, tax display and maintenance mode. Site hours stay on each site." />
      <QueryState data={settings.data} loading={settings.loading} error={settings.error} onRetry={settings.reload}>
        {(data) => <SettingsForm initial={data} onSaved={settings.reload} />}
      </QueryState>
    </div>
  )
}

function SettingsForm({ initial, onSaved }: { initial: PlatformSettings; onSaved: () => void }) {
  const [form, setForm] = useState(initial)
  const [pending, setPending] = useState(false)

  function set<K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function save() {
    setPending(true)
    try {
      await saveAdminSettings(form)
      toast.success("Settings saved")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  async function onLogo(file: File | undefined) {
    if (!file) return
    try {
      await uploadAdminLogo(file)
      toast.success("Logo saved")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminSection title="Business identity" footer={<Button disabled={pending} onClick={() => void save()}>Save settings</Button>}>
        <LabelledField id="business-name" label="Business name"><Input id="business-name" value={form.businessName} onChange={(event) => set("businessName", event.target.value)} /></LabelledField>
        <LabelledField id="legal-name" label="Legal name"><Input id="legal-name" value={form.legalName} onChange={(event) => set("legalName", event.target.value)} /></LabelledField>
        <LabelledField id="contact-email" label="Contact email"><Input id="contact-email" value={form.contactEmail} onChange={(event) => set("contactEmail", event.target.value)} /></LabelledField>
        <LabelledField id="contact-phone" label="Phone"><Input id="contact-phone" value={form.contactPhone} onChange={(event) => set("contactPhone", event.target.value)} /></LabelledField>
        <LabelledField id="address" label="Address"><Input id="address" value={form.address} onChange={(event) => set("address", event.target.value)} /></LabelledField>
        <LabelledField id="website" label="Website"><Input id="website" value={form.website} onChange={(event) => set("website", event.target.value)} /></LabelledField>
        <LabelledField id="description" label="Description"><Textarea id="description" value={form.description} onChange={(event) => set("description", event.target.value)} /></LabelledField>
        <LabelledField id="logo" label="Logo"><Input id="logo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void onLogo(event.target.files?.[0])} /></LabelledField>
      </AdminSection>
      <AdminSection title="Regional settings">
        <LabelledField id="timezone" label="Timezone"><Input id="timezone" value={form.timezone} onChange={(event) => set("timezone", event.target.value)} /></LabelledField>
        <LabelledField id="currency" label="Currency"><Input id="currency" value={form.currency} onChange={(event) => set("currency", event.target.value)} /></LabelledField>
        <LabelledField id="locale" label="Locale"><Input id="locale" value={form.locale} onChange={(event) => set("locale", event.target.value)} /></LabelledField>
        <LabelledField id="date-format" label="Date format"><Input id="date-format" value={form.dateFormat} onChange={(event) => set("dateFormat", event.target.value)} /></LabelledField>
        <LabelledField id="time-format" label="Time format"><Input id="time-format" value={form.timeFormat} onChange={(event) => set("timeFormat", event.target.value)} /></LabelledField>
        <LabelledField id="language" label="Language"><Input id="language" value={form.language} onChange={(event) => set("language", event.target.value)} /></LabelledField>
      </AdminSection>
      <AdminSection title="Tax" description="Changing the rate does not rewrite historical payments.">
        <LabelledField id="tax-rate" label="Tax rate (basis points)"><Input id="tax-rate" type="number" value={form.taxRateBps} onChange={(event) => set("taxRateBps", Number(event.target.value))} /></LabelledField>
        <LabelledField id="tax-mode" label="Display mode">
          <select id="tax-mode" className="h-9 rounded-md border px-3 text-sm" value={form.taxDisplayMode} onChange={(event) => set("taxDisplayMode", event.target.value as PlatformSettings["taxDisplayMode"])}>
            <option value="inclusive">Inclusive</option>
            <option value="exclusive">Exclusive</option>
          </select>
        </LabelledField>
      </AdminSection>
      <AdminSection title="Operations">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm">Maintenance mode</span>
          <Switch checked={form.maintenanceMode} onCheckedChange={(checked) => set("maintenanceMode", Boolean(checked))} />
        </div>
        <LabelledField id="maintenance-message" label="Customer maintenance message"><Textarea id="maintenance-message" value={form.maintenanceMessage} onChange={(event) => set("maintenanceMessage", event.target.value)} /></LabelledField>
        <LabelledField id="login-attempts" label="Login attempts before lockout"><Input id="login-attempts" type="number" value={form.loginMaxAttempts} onChange={(event) => set("loginMaxAttempts", Number(event.target.value))} /></LabelledField>
        <LabelledField id="lockout-minutes" label="Lockout minutes"><Input id="lockout-minutes" type="number" value={form.loginLockoutMinutes} onChange={(event) => set("loginLockoutMinutes", Number(event.target.value))} /></LabelledField>
      </AdminSection>
    </div>
  )
}
