import { describe, expect, it } from "vitest"

import { EMPTY_DRAFT, firstIncompleteStep, withAppointment, withService } from "@/lib/booking/draft"
import { formatMoney } from "@/lib/format"

describe("booking draft", () => {
  it("starts at the service step", () => {
    expect(firstIncompleteStep(EMPTY_DRAFT).key).toBe("service")
  })

  it("clears later choices when the service changes", () => {
    const draft = withAppointment(withService(EMPTY_DRAFT, "full-groom"), "full-groom-xs", 0)
    expect(withService(draft, "play-care").variantId).toBeNull()
  })
})

describe("money", () => {
  it("formats AUD cents", () => {
    expect(formatMoney(3000)).toMatch(/30/)
  })
})
