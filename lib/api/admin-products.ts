import { ApiError, notFound, parseInput, request } from "@/lib/api/client"
import { beginAdmin, commitAdmin } from "@/lib/api/admin-save"
import { addDays } from "@/lib/dates"
import { todaySydney } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import type { Id } from "@/lib/types"
import {
  giftCardSchema,
  membershipSchema,
  packageSchema,
  rulesSchema,
  type GiftCardInput,
  type MembershipInput,
  type PackageInput,
  type RulesInput,
} from "@/lib/validation/admin"
import { z } from "zod"

function fail(message: string): never {
  throw new ApiError("VALIDATION_ERROR", message)
}

export function updatePackage(productId: Id, input: PackageInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(packageSchema, input)
    const product = getDb().packageProducts.find((candidate) => candidate.id === productId)
    if (!product) notFound("Package")
    product.name = data.name
    product.visits = data.visits
    product.validityMonths = data.validityMonths
    product.priceCents = data.price
    product.dogCount = data.dogCount
    product.includesTransport = data.includesTransport
    product.includesAdventure = data.includesAdventure
    product.dayType = data.dayType
    const known = new Set(getDb().categories.map((category) => category.id))
    if (data.categoryIds.some((id) => !known.has(id))) fail("Choose services from the catalogue.")
    product.categoryIds = data.categoryIds
    if (data.packageCategoryId && !getDb().packageCategories.some((category) => category.id === data.packageCategoryId)) {
      fail("Choose a package category from the list.")
    }
    product.packageCategoryId = data.packageCategoryId
    commitAdmin(session, "catalogue.update", "package", product.id, `Updated package ${product.name}.`)
    return { id: product.id }
  })
}

export function updateMembershipPlan(planId: Id, input: MembershipInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(membershipSchema, input)
    const plan = getDb().membershipPlans.find((candidate) => candidate.id === planId)
    if (!plan) notFound("Membership")
    plan.weeklyPriceCents = data.weeklyPrice
    plan.visitsPerWeek = data.visitsPerWeek
    plan.setupFeeCents = data.setupFee
    commitAdmin(session, "catalogue.update", "membership_plan", plan.id, `Updated membership ${plan.name}.`)
    return { id: plan.id }
  })
}

export function updateGiftCardProduct(productId: Id, input: GiftCardInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(giftCardSchema, input)
    const product = getDb().giftCardProducts.find((candidate) => candidate.id === productId)
    if (!product) notFound("Gift card")
    product.amountCents = data.amount
    commitAdmin(session, "catalogue.update", "gift_card", product.id, "Updated a gift card denomination.")
    return { id: product.id }
  })
}

export function listIssuedGiftCards() {
  return request(() => {
    beginAdmin("catalogue.manage")
    return getDb().giftCards.map((card) => ({
      id: card.id,
      code: card.code,
      amountCents: card.amountCents,
      balanceCents: card.balanceCents,
      recipientName: card.recipientName,
      createdAt: card.createdAt,
    }))
  })
}

export function getCatalogueRules() {
  return request(() => {
    beginAdmin("catalogue.manage")
    return getDb().rules
  })
}

export function updateCatalogueRules(input: RulesInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(rulesSchema, input)
    const db = getDb()
    const dates = data.longWeekendDatesText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
    const dateSchema = z.iso.date()
    const longWeekendDates = [...new Set(dates)].sort()
    longWeekendDates.forEach((date) => {
      if (!dateSchema.safeParse(date).success) fail("Each long-weekend date must be a YYYY-MM-DD date.")
      if (date < addDays(todaySydney(), -83)) fail("Long-weekend dates must fall in the last 12 weeks or later.")
    })
    const known = new Set(db.categories.map((category) => category.id))
    const lapsedWeeksByCategoryId: Record<string, number> = {}
    data.lapsedText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line) => {
        const [categoryId, weeksText] = line.split(/\s+/)
        const weeks = Number(weeksText)
        if (!categoryId || !known.has(categoryId) || !Number.isInteger(weeks) || weeks < 1 || weeks > 104) {
          fail("Each lapsed row must be a service id and a number of weeks from 1 to 104.")
        }
        lapsedWeeksByCategoryId[categoryId] = weeks
      })
    const limitText = data.chargeLimitText.trim()
    let chargeLimitCents: number | null = null
    if (limitText) {
      if (!/^\d+(\.\d{1,2})?$/.test(limitText)) fail("Enter the charge limit in dollars, or leave it blank.")
      chargeLimitCents = Math.round(Number(limitText) * 100)
      if (chargeLimitCents <= 0) fail("Enter the charge limit in dollars, or leave it blank.")
    }
    db.rules = {
      memberDiscountPercent: data.memberDiscountPercent,
      longWeekendSurchargePercent: data.longWeekendSurchargePercent,
      longWeekendDates,
      groomingSeniorAge: data.groomingSeniorAge,
      groomingEntireMaleKg: data.groomingEntireMaleKg,
      lapsedWeeksByCategoryId,
      chargeLimitCents,
    }
    commitAdmin(session, "catalogue.update", "rules", "rules", "Updated business rules.")
    return { chargeLimitCents }
  })
}
