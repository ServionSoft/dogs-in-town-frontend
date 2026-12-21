import { generateBookings } from "@/lib/mock/bookings"
import { ADD_ONS, CATEGORIES, SITES } from "@/lib/mock/catalogue"
import { CATALOGUE_RULES, CURRENT_TERMS_VERSION, TERMS_VERSIONS } from "@/lib/mock/catalogue-config"
import { generateCommerce } from "@/lib/mock/commerce"
import { INTAKE_QUESTIONS } from "@/lib/mock/intake-forms"
import { COUPONS, PACKAGE_COUPONS } from "@/lib/mock/coupons"
import {
  generateAuditLogs,
  generateDailyMetrics,
  generateIntegrations,
  generateSyncEvents,
  generateXeroMappings,
} from "@/lib/mock/operations"
import { generatePaymentLinks } from "@/lib/mock/payment-links"
import { generatePeople, TRANSPORT_ZONES } from "@/lib/mock/people"
import {
  defaultPackageCategoryId,
  GIFT_CARD_PRODUCTS,
  MEMBERSHIP_PLANS,
  PACKAGE_CATEGORIES,
  PACKAGE_PRODUCTS,
} from "@/lib/mock/products"
import { createRandom } from "@/lib/mock/random"
import { STAFF_USERS } from "@/lib/mock/staff"
import { roleCapabilityOverride, setRoleCapabilityOverride, type RoleCapabilityMap } from "@/lib/role-access"
import type { CatalogueRules, IntakeQuestion, Purchase, TermsVersion, TripStatus } from "@/lib/types"

const SEED = 20261111

function buildDb() {
  const random = createRandom(SEED)
  const people = generatePeople(random)
  const commerce = generateCommerce(random, people)
  const bookingData = generateBookings(random, people, commerce)

  return {
    sites: structuredClone(SITES),
    categories: structuredClone(CATEGORIES),
    addOns: structuredClone(ADD_ONS),
    packageProducts: structuredClone(PACKAGE_PRODUCTS),
    packageCategories: structuredClone(PACKAGE_CATEGORIES),
    membershipPlans: structuredClone(MEMBERSHIP_PLANS),
    giftCardProducts: structuredClone(GIFT_CARD_PRODUCTS),
    coupons: structuredClone(COUPONS),
    packageCoupons: structuredClone(PACKAGE_COUPONS),
    purchases: [] as Purchase[],
    transportZones: structuredClone(TRANSPORT_ZONES),
    staffUsers: structuredClone(STAFF_USERS),
    intakeQuestions: structuredClone(INTAKE_QUESTIONS),
    termsVersions: structuredClone(TERMS_VERSIONS),
    currentTermsVersion: CURRENT_TERMS_VERSION,
    rules: structuredClone(CATALOGUE_RULES),
    ...people,
    ...commerce,
    ...bookingData,
    paymentLinks: generatePaymentLinks(bookingData.bookings, bookingData.payments),
    transportProgress: {} as Record<string, TripStatus>,
    integrations: generateIntegrations(),
    xeroMappings: generateXeroMappings(),
    syncEvents: generateSyncEvents(random),
    auditLogs: generateAuditLogs(random),
    dailyMetrics: generateDailyMetrics(random),
    metricsGeneratedAt: new Date().toISOString(),
  }
}

export type MockDb = ReturnType<typeof buildDb>

const CATALOGUE_KEY = "dit.mock.catalogue"

type CatalogueSnapshot = {
  sites: MockDb["sites"]
  categories: MockDb["categories"]
  addOns: MockDb["addOns"]
  packageProducts: MockDb["packageProducts"]
  /** Optional so snapshots saved before package categories existed still load. */
  packageCategories?: MockDb["packageCategories"]
  membershipPlans: MockDb["membershipPlans"]
  giftCardProducts: MockDb["giftCardProducts"]
  transportZones: MockDb["transportZones"]
  staffUsers: MockDb["staffUsers"]
  intakeQuestions: IntakeQuestion[]
  termsVersions: TermsVersion[]
  currentTermsVersion: string
  rules: CatalogueRules
  /** Optional so snapshots saved before coupons existed still load. */
  packageCoupons?: MockDb["packageCoupons"]
  roleCapabilities?: RoleCapabilityMap | null
}

function snapshotOf(db: MockDb): CatalogueSnapshot {
  return {
    sites: db.sites,
    categories: db.categories,
    addOns: db.addOns,
    packageProducts: db.packageProducts,
    packageCategories: db.packageCategories,
    membershipPlans: db.membershipPlans,
    giftCardProducts: db.giftCardProducts,
    transportZones: db.transportZones,
    staffUsers: db.staffUsers,
    intakeQuestions: db.intakeQuestions,
    termsVersions: db.termsVersions,
    currentTermsVersion: db.currentTermsVersion,
    rules: { ...db.rules, chargeLimitCents: db.rules.chargeLimitCents ?? null },
    packageCoupons: db.packageCoupons,
    roleCapabilities: roleCapabilityOverride(),
  }
}

function applySnapshot(db: MockDb, snapshot: CatalogueSnapshot) {
  db.sites = snapshot.sites.map((site) => ({ ...site, imageUrl: site.imageUrl ?? null }))
  db.categories = snapshot.categories.map((category) => ({ ...category, details: category.details ?? [] }))
  db.addOns = snapshot.addOns
  db.packageProducts = snapshot.packageProducts.map((product) => ({
    ...product,
    packageCategoryId: product.packageCategoryId === undefined ? defaultPackageCategoryId(product) : product.packageCategoryId,
  }))
  if (snapshot.packageCategories) db.packageCategories = snapshot.packageCategories
  db.membershipPlans = snapshot.membershipPlans
  db.giftCardProducts = snapshot.giftCardProducts
  db.transportZones = snapshot.transportZones
  db.staffUsers = snapshot.staffUsers
  db.intakeQuestions = snapshot.intakeQuestions
  db.termsVersions = snapshot.termsVersions
  db.currentTermsVersion = snapshot.currentTermsVersion
  db.rules = { ...snapshot.rules, chargeLimitCents: snapshot.rules.chargeLimitCents ?? null }
  if (snapshot.packageCoupons) db.packageCoupons = snapshot.packageCoupons
  setRoleCapabilityOverride(snapshot.roleCapabilities ?? null)
}

let instance: MockDb | null = null
let hydrated = false

/** In-memory dataset. Catalogue edits are also stored in this browser so a reload keeps them. */
export function getDb(): MockDb {
  instance ??= buildDb()
  if (!hydrated && typeof window !== "undefined") {
    hydrated = true
    const raw = window.localStorage.getItem(CATALOGUE_KEY)
    if (raw) {
      try {
        applySnapshot(instance, JSON.parse(raw) as CatalogueSnapshot)
      } catch {
        window.localStorage.removeItem(CATALOGUE_KEY)
      }
    }
  }
  return instance
}

export function saveCatalogue() {
  if (typeof window === "undefined" || !instance) return
  window.localStorage.setItem(CATALOGUE_KEY, JSON.stringify(snapshotOf(instance)))
}

/** Drops admin catalogue edits. Bookings, clients and payments stay as they are this session. */
export function resetCatalogue() {
  setRoleCapabilityOverride(null)
  const fresh = buildDb()
  const db = getDb()
  applySnapshot(db, snapshotOf(fresh))
  if (typeof window !== "undefined") window.localStorage.removeItem(CATALOGUE_KEY)
}
