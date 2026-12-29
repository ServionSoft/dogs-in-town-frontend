import { describe, expect, it } from "vitest"

import { completeAuthentication } from "@/lib/api/booking-create"
import { completePayLink } from "@/lib/api/pay-links"
import { completePurchaseAuthentication } from "@/lib/api/purchases"
import { completeStaffCharge } from "@/lib/api/staff-charges"
import { isDateUnavailable } from "@/lib/booking/availability"
import { can } from "@/lib/permissions"
import { membershipBilling } from "@/lib/purchases/rules"
import { purchaseSuccessPath } from "@/lib/purchases/success-path"
import { zoneSchema } from "@/lib/validation/admin"

describe("phase 1 frontend contracts", () => {
  it("charges the membership setup fee today", () => {
    const billing = membershipBilling({ setupFeeCents: 14000, weeklyPriceCents: 7000 }, "2027-01-12")
    expect(billing.dueTodayCents).toBe(14000)
    expect(billing.upcoming[0]?.cents).toBe(7000)
  })

  it("does not grant capabilities without a backend session matrix", () => {
    expect(can("admin", "catalogue.manage")).toBe(false)
    expect(can("front_desk", "catalogue.manage")).toBe(false)
    expect(can("client", "bookings.view")).toBe(false)
  })

  it("keeps a guest token on the purchase success path", () => {
    expect(purchaseSuccessPath("abc", "guest-token")).toBe("/purchase/success/abc?guest=guest-token")
  })

  it("does not treat a pending purchase as paid", () => {
    expect(purchaseSuccessPath("abc")).toBe("/purchase/success/abc")
  })

  it("lets a closed day be selected so the Acuity reason can be shown", () => {
    expect(
      isDateUnavailable({
        date: "2026-12-28",
        closedReason: "Live availability is pending the Acuity connection",
        slots: [],
      })
    ).toBe(false)
    expect(isDateUnavailable({ date: "2026-12-28", closedReason: null, slots: [{ time: "09:00", startAt: "2026-12-27T22:00:00.000Z", remaining: 0, available: false }] })).toBe(true)
  })

  it("accepts optional transport windows", () => {
    const parsed = zoneSchema.parse({
      name: "Alexandria run",
      suburbsText: "Alexandria",
      pickupWindow: "7:00–9:30am",
      dropoffWindow: "2:00–5:00pm",
    })
    expect(parsed.pickupWindow).toBe("7:00–9:30am")
  })

  it("keeps 3DS completion pending until Stripe is connected", async () => {
    expect(() => completePurchaseAuthentication("challenge", true)).toThrow(/Stripe/)
    expect(() => completeStaffCharge("challenge", true)).toThrow(/Stripe/)
    await expect(completeAuthentication("challenge", true)).rejects.toThrow(/Stripe/)
    await expect(completePayLink("challenge", true)).rejects.toThrow(/Stripe/)
  })
})
