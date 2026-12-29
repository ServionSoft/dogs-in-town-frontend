import { describe, expect, it } from "vitest"

import { can } from "@/lib/permissions"
import { AUDIT_ACTION } from "@/lib/status"

describe("admin platform frontend contracts", () => {
  it("does not invent admin capabilities without a session", () => {
    expect(can("admin", "settings.manage")).toBe(false)
    expect(can("manager", "health.view")).toBe(false)
  })

  it("labels the new audit actions", () => {
    expect(AUDIT_ACTION["settings.update"]?.label).toBe("Settings updated")
    expect(AUDIT_ACTION["job.run"]?.label).toBe("Job run manually")
    expect(AUDIT_ACTION["security.unlock"]?.label).toBe("Account unlocked")
  })
})
