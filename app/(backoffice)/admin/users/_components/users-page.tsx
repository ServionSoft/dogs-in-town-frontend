"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { CheckField, LabelledField } from "@/components/backoffice/labelled-field"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useApi } from "@/hooks/use-api"
import { inviteStaffUser, listStaffUsers, updateStaffUser } from "@/lib/api/admin-users"
import { errorMessage } from "@/lib/api/errors"
import { listSites } from "@/lib/api/catalogue"
import { ROLE_LABELS } from "@/lib/permissions"
import type { Site, StaffUser } from "@/lib/types"
import { RoleMatrix } from "./role-matrix"

const ROLES = (["front_desk", "groomer", "driver", "manager", "admin"] as const).map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}))

export function UsersPage() {
  const users = useApi("admin-users", listStaffUsers)
  const sites = useApi("admin-user-sites", listSites)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Users" description="Invite, role, site access and deactivate. A new staff member can sign in after they accept the invite." />
      <QueryState data={sites.data} loading={sites.loading} error={sites.error} onRetry={sites.reload}>
        {(siteRows) => (
          <>
            <Invite sites={siteRows} onSaved={users.reload} />
            <QueryState data={users.data} loading={users.loading} error={users.error} onRetry={users.reload}>
              {(rows) => (
                <AdminSection title="Team" description={`${rows.filter((user) => user.active).length} active of ${rows.length}`} contentClassName="px-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-4">Person</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Sites</TableHead>
                        <TableHead>Active</TableHead>
                        <TableHead className="pr-4 text-right">
                          <span className="sr-only">Save</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((user) => (
                        <UserRow key={user.id} user={user} sites={siteRows} onSaved={users.reload} />
                      ))}
                    </TableBody>
                  </Table>
                </AdminSection>
              )}
            </QueryState>
            <RoleMatrix />
          </>
        )}
      </QueryState>
    </div>
  )
}

function Invite({ sites, onSaved }: { sites: Site[]; onSaved: () => void }) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<StaffUser["role"]>("front_desk")
  const [siteIds, setSiteIds] = useState<string[]>(sites[0] ? [sites[0].id] : [])
  const [pending, setPending] = useState(false)

  async function invite() {
    setPending(true)
    try {
      const invited = await inviteStaffUser({ name, email, role, siteIds, active: true })
      toast.success(
        invited.emailQueued
          ? `Invitation accepted by the mail provider for ${email}.`
          : `Staff record saved for ${email}. Invitation email was not accepted.`
      )
      setName("")
      setEmail("")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Invite a team member"
      description="Creates a staff record and a 7-day invite. The email is marked sent only after the mail provider accepts it."
      footer={
        <Button disabled={pending} onClick={() => void invite()}>
          Send invite
        </Button>
      }
    >
      <div className="grid gap-4 md:grid-cols-3">
        <LabelledField id="invite-name" label="Name">
          <Input id="invite-name" value={name} onChange={(event) => setName(event.target.value)} />
        </LabelledField>
        <LabelledField id="invite-email" label="Email">
          <Input id="invite-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </LabelledField>
        <LabelledField id="invite-role" label="Role">
          <RoleSelect id="invite-role" role={role} onChange={setRole} />
        </LabelledField>
      </div>
      <LabelledField id="invite-sites" label="Site access">
        <SiteChecks idPrefix="invite" sites={sites} siteIds={siteIds} onChange={setSiteIds} />
      </LabelledField>
    </AdminSection>
  )
}

function UserRow({ user, sites, onSaved }: { user: StaffUser; sites: Site[]; onSaved: () => void }) {
  const [role, setRole] = useState(user.role)
  const [siteIds, setSiteIds] = useState(user.siteIds)
  const [active, setActive] = useState(user.active)
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await updateStaffUser(user.id, { role, siteIds, active })
      toast.success(`${user.name} saved`)
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <TableRow className={active ? undefined : "text-muted-foreground"}>
      <TableCell className="pl-4">
        <span className="block font-medium">{user.name}</span>
        <span className="block text-xs text-muted-foreground">{user.email}</span>
      </TableCell>
      <TableCell>
        <RoleSelect id={`${user.id}-role`} label={`Role for ${user.name}`} role={role} onChange={setRole} />
      </TableCell>
      <TableCell className="max-w-md whitespace-normal">
        <SiteChecks idPrefix={user.id} sites={sites} siteIds={siteIds} onChange={setSiteIds} />
      </TableCell>
      <TableCell>
        <Switch checked={active} onCheckedChange={setActive} aria-label={`${user.name} is active`} />
      </TableCell>
      <TableCell className="pr-4 text-right">
        <Button size="sm" variant="outline" disabled={pending} onClick={() => void save()}>
          Save
        </Button>
      </TableCell>
    </TableRow>
  )
}

type RoleSelectProps = {
  id: string
  label?: string
  role: StaffUser["role"]
  onChange: (role: StaffUser["role"]) => void
}

function RoleSelect({ id, label, role, onChange }: RoleSelectProps) {
  return (
    <Select items={ROLES} value={role} onValueChange={(value) => onChange(ROLES.find((item) => item.value === value)?.value ?? "front_desk")}>
      <SelectTrigger id={id} aria-label={label} className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ROLES.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

type SiteChecksProps = { idPrefix: string; sites: Site[]; siteIds: string[]; onChange: (ids: string[]) => void }

function SiteChecks({ idPrefix, sites, siteIds, onChange }: SiteChecksProps) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {sites.map((site) => (
        <CheckField
          key={site.id}
          id={`${idPrefix}-site-${site.id}`}
          label={site.name}
          checked={siteIds.includes(site.id)}
          onCheckedChange={(checked) => onChange(checked ? [...siteIds, site.id] : siteIds.filter((id) => id !== site.id))}
        />
      ))}
    </div>
  )
}
