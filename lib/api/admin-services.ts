import { ApiError, notFound, parseInput, request } from "@/lib/api/client"
import { beginAdmin, commitAdmin } from "@/lib/api/admin-save"
import { getDb } from "@/lib/mock/db"
import type { Id } from "@/lib/types"
import {
  addOnSchema,
  categoryCommercialSchema,
  categoryContentSchema,
  siteSchema,
  variantSchema,
  weightBandSchema,
  type AddOnInput,
  type CategoryCommercialInput,
  type CategoryContentInput,
  type SiteInput,
  type VariantInput,
  type WeightBandInput,
} from "@/lib/validation/admin"

function fail(message: string): never {
  throw new ApiError("VALIDATION_ERROR", message)
}

function categoryOrThrow(id: Id) {
  const category = getDb().categories.find((candidate) => candidate.id === id)
  if (!category) notFound("Service")
  return category
}

export function updateSite(siteId: Id, input: SiteInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(siteSchema, input)
    const db = getDb()
    const site = db.sites.find((candidate) => candidate.id === siteId)
    if (!site) notFound("Site")
    const known = new Set(db.categories.map((category) => category.id))
    if (data.categoryIds.some((id) => !known.has(id))) fail("Choose services from the catalogue.")
    Object.assign(site, data)
    commitAdmin(session, "catalogue.update", "site", site.id, `Updated site ${site.name}.`)
    return { id: site.id }
  })
}

export function updateCategoryContent(categoryId: Id, input: CategoryContentInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(categoryContentSchema, input)
    const category = categoryOrThrow(categoryId)
    category.name = data.name
    category.shortDescription = data.shortDescription
    category.details = data.detailsText
    category.sortOrder = data.sortOrder
    category.visible = data.visible
    category.imageUrl = data.imageUrl || null
    commitAdmin(session, "catalogue.update", "category", category.id, `Updated ${category.name}.`)
    return { id: category.id }
  })
}

export function updateCategoryCommercial(categoryId: Id, input: CategoryCommercialInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(categoryCommercialSchema, input)
    const category = categoryOrThrow(categoryId)
    category.flow = data.flow
    category.paymentMode = data.paymentMode
    category.calendarName = data.calendarName
    category.minNoticeDays = data.minNoticeDays
    category.minWeightKg = data.minWeightKg
    category.newClientsOnly = data.newClientsOnly
    category.requiresIntro = data.requiresIntro
    category.rules = data.rulesText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
    if (data.paymentMode === "full") {
      category.depositCents = null
      category.depositBasis = null
    } else {
      const deposit = parseInput(zDeposit, { price: data.deposit })
      if (!data.depositBasis) fail("Choose how the deposit is charged.")
      category.depositCents = deposit.deposit
      category.depositBasis = data.depositBasis
    }
    commitAdmin(session, "catalogue.update", "category", category.id, `Updated pricing for ${category.name}.`)
    return { id: category.id }
  })
}

const zDeposit = variantSchema.pick({ price: true }).transform((value) => ({ deposit: value.price }))

export function updateVariant(categoryId: Id, variantId: Id, input: VariantInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(variantSchema, input)
    const category = categoryOrThrow(categoryId)
    const variant = category.variants.find((candidate) => candidate.id === variantId)
    if (!variant) notFound("Variant")
    variant.priceCents = data.price
    variant.durationMinutes = data.durationMinutes
    variant.acuityAppointmentTypeId = data.acuityAppointmentTypeId
    variant.isFromPrice = data.isFromPrice
    variant.dogCount = data.dogCount
    commitAdmin(session, "catalogue.update", "category", category.id, `Updated a price on ${category.name}.`)
    return { id: variant.id }
  })
}

export function updateWeightBand(categoryId: Id, bandId: Id, input: WeightBandInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(weightBandSchema, input)
    if (data.maxKg !== null && data.maxKg < data.minKg) fail("The maximum weight must be at least the minimum.")
    const category = categoryOrThrow(categoryId)
    const band = category.weightBands.find((candidate) => candidate.id === bandId)
    if (!band) notFound("Weight band")
    band.label = data.label
    band.minKg = data.minKg
    band.maxKg = data.maxKg
    const variant = category.variants.find((candidate) => candidate.weightBandId === band.id)
    if (variant) variant.name = data.label
    commitAdmin(session, "catalogue.update", "category", category.id, `Updated the ${data.label} band on ${category.name}.`)
    return { id: band.id }
  })
}

export function updateAddOn(addOnId: Id, input: AddOnInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(addOnSchema, input)
    const db = getDb()
    const addOn = db.addOns.find((candidate) => candidate.id === addOnId)
    if (!addOn) notFound("Add-on")
    const known = new Set(db.categories.map((category) => category.id))
    if (data.categoryIds.some((id) => !known.has(id))) fail("Choose services from the catalogue.")
    addOn.name = data.name
    addOn.priceCents = data.price
    addOn.isFromPrice = data.isFromPrice
    addOn.paymentTiming = data.paymentTiming
    db.categories.forEach((category) => {
      const selected = data.categoryIds.includes(category.id)
      const has = category.addOnIds.includes(addOn.id)
      if (selected && !has) category.addOnIds.push(addOn.id)
      if (!selected && has) category.addOnIds = category.addOnIds.filter((id) => id !== addOn.id)
    })
    commitAdmin(session, "catalogue.update", "add_on", addOn.id, `Updated add-on ${addOn.name}.`)
    return { id: addOn.id }
  })
}
