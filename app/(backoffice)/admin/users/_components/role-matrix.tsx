"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useApi } from "@/hooks/use-api"
import { getRoleCapabilities, updateRoleCapabilities } from "@/lib/api/admin-users"
import { errorMessage } from "@/lib/api/errors"
import { CAPABILITY_LABELS, ROLE_LABELS, type Capability } from "@/lib/permissions"
import type { StaffRole } from "@/lib/role-access"

const ROLES: StaffRole[] = ["front_desk", "groomer", "driver", "manager", "admin"]
const CAPABILITIES = Object.keys(CAPABILITY_LABELS) as Capability[]

export function RoleMatrix() {
  const matrix = useApi("admin-role-matrix", getRoleCapabilities)
  return (
    <QueryState data={matrix.data} loading={matrix.loading} error={matrix.error} onRetry={matrix.reload}>
      {(data) => <MatrixEditor key={JSON.stringify(data)} initial={data} onSaved={matrix.reload} />}
    </QueryState>
  )
}

function MatrixEditor({ initial, onSaved }: { initial: Record<StaffRole, Capability[]>; onSaved: () => void }) {
  const [grid, setGrid] = useState(initial)
  const [pending, setPending] = useState(false)

  function toggle(role: StaffRole, capability: Capability) {
    setGrid((current) => {
      const list = current[role]
      return {
        ...current,
        [role]: list.includes(capability) ? list.filter((item) => item !== capability) : [...list, capability],
      }
    })
  }

  async function save() {
    setPending(true)
    try {
      await updateRoleCapabilities(grid)
      toast.success("Capabilities saved")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminSection
      title="Role capabilities"
      description="What each role can do across the back office."
      contentClassName="px-0"
      footer={
        <Button disabled={pending} onClick={() => void save()}>
          Save capabilities
        </Button>
      }
    >
      <Table className="min-w-[40rem]">
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Capability</TableHead>
            {ROLES.map((role) => (
              <TableHead key={role} className="text-center">
                {ROLE_LABELS[role]}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {CAPABILITIES.map((capability) => (
            <TableRow key={capability}>
              <TableCell className="pl-4">{CAPABILITY_LABELS[capability]}</TableCell>
              {ROLES.map((role) => (
                <TableCell key={role} className="text-center">
                  <Checkbox
                    aria-label={`${ROLE_LABELS[role]}: ${CAPABILITY_LABELS[capability]}`}
                    checked={grid[role].includes(capability)}
                    onCheckedChange={() => toggle(role, capability)}
                  />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </AdminSection>
  )
}
