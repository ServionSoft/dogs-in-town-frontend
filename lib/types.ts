export type Id = string

/** ISO 8601 date-time string. All business dates are interpreted in Australia/Sydney. */
export type IsoDateTime = string
/** ISO 8601 calendar date (YYYY-MM-DD), Australia/Sydney. */
export type IsoDate = string
/** Money is always integer cents, AUD incl. GST. */
export type Cents = number

// ---------------------------------------------------------------------------
// API envelope (matches the backend contract)
// ---------------------------------------------------------------------------

export type ApiSuccess<T> = { success: true; data: T; message?: string }
export type ApiFailure = {
  success: false
  error: { code: string; message: string }
}
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure

export type Paginated<T> = {
  items: T[]
  page: number
  pageSize: number
  total: number
}

// ---------------------------------------------------------------------------
// Sites
// ---------------------------------------------------------------------------

export type Site = {
  id: Id
  name: string
  address: string
  suburb: string
  postcode: string
  isTransportHub: boolean
  openingHours: string
  /** Acuity calendar for this shop. Empty keeps the site-and-service id used on older bookings. */
  acuityCalendarId: string
  categoryIds: Id[]
  imageUrl: string | null
  dayCapacity?: number
}

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------

export type PurchaseFlow = "instant" | "request"
export type PaymentMode = "full" | "deposit"
export type DepositBasis = "per_dog" | "per_dog_per_night"

export type ServiceLine =
  | "intro"
  | "playcare"
  | "adventures"
  | "grooming"
  | "boarding"
  | "pawties"
  | "puppy_yoga"

export type WeightBand = {
  id: Id
  label: string
  minKg: number
  maxKg: number | null
}

export type ServiceVariant = {
  id: Id
  name: string
  priceCents: Cents
  /** "from" price is shown when the final price depends on coat or condition. */
  isFromPrice: boolean
  dogCount: 1 | 2
  includesTransport: boolean
  weightBandId: Id | null
  durationMinutes: number
  acuityAppointmentTypeId: string
}

export type ServiceCategory = {
  id: Id
  slug: string
  name: string
  shortDescription: string
  /** Longer "what's included" paragraphs shown on the service page. */
  details: string[]
  serviceLine: ServiceLine
  flow: PurchaseFlow
  paymentMode: PaymentMode
  depositCents: Cents | null
  depositBasis: DepositBasis | null
  newClientsOnly: boolean
  requiresIntro: boolean
  minWeightKg: number | null
  minNoticeDays: number
  weightBands: WeightBand[]
  variants: ServiceVariant[]
  addOnIds: Id[]
  rules: string[]
  calendarName: string
  sortOrder: number
  /** Hidden services stay in the catalogue but drop off the public list and the wizard. */
  visible: boolean
  imageUrl: string | null
}

export type AddOnPaymentTiming = "at_booking" | "in_store"
export type AddOnGroup = "grooming" | "transport" | "daycare" | "extras" | "tips"

export type AddOn = {
  id: Id
  name: string
  group: AddOnGroup
  priceCents: Cents
  isFromPrice: boolean
  paymentTiming: AddOnPaymentTiming
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

export type PackageProduct = {
  id: Id
  name: string
  /** Shared by the 5- and 10-visit versions of the same package. */
  familyName: string
  visits: 5 | 10
  validityMonths: number
  priceCents: Cents
  dogCount: 1 | 2
  includesTransport: boolean
  includesAdventure: boolean
  dayType: "full" | "half" | "adventure_only"
  /** Services this pass can pay for. Empty keeps the day-type rules. */
  categoryIds: Id[]
  /** Shop group the package is listed under (old portal: tb_package_category_logo). Null = "More packages". */
  packageCategoryId: Id | null
}

/** A group on the Packages page, e.g. "Playcare" or "Adventures" (old portal: tb_package_category). */
export type PackageCategory = {
  id: Id
  title: string
  description: string
  /** http(s) URL, a /public path, or a small uploaded data URL. */
  imageUrl: string | null
  sortOrder: number
  /** Archived groups and their packages are hidden from the shop and cannot be bought. */
  archived: boolean
}

export type MembershipPlanType =
  | "playcare"
  | "playcare_transport"
  | "playcare_adventure"
  | "playcare_adventure_transport"

export type MembershipPlan = {
  id: Id
  planType: MembershipPlanType
  name: string
  visitsPerWeek: number
  weeklyPriceCents: Cents
  /** Setup fee = two weeks at full price (SOW 7.2). */
  setupFeeCents: Cents
}

export type GiftCardProduct = { id: Id; amountCents: Cents }

export type IntakeQuestion = {
  id: Id
  serviceLine: ServiceLine
  /** Stable key used in form field names and dog prefills. */
  questionKey: string
  label: string
  kind: "text" | "textarea" | "select" | "photo"
  required: boolean
  options: string[]
  description: string
  perBooking: boolean
  hidden: boolean
  sortOrder: number
}

export type TermsVersion = {
  version: string
  paragraphs: string[]
  publishedAt: IsoDateTime
}

export type CatalogueRules = {
  memberDiscountPercent: number
  longWeekendSurchargePercent: number
  /** Empty until an admin adds dates. A matching stay adds this percent on the quote. */
  longWeekendDates: IsoDate[]
  groomingSeniorAge: number
  groomingEntireMaleKg: number
  /** Weeks since the last visit, per category. A missing category has no threshold yet. */
  lapsedWeeksByCategoryId: Record<string, number>
  /** Null means no threshold. A charge above this needs a manager when the role cannot approve it. */
  chargeLimitCents: number | null
}

export type Coupon = {
  code: string
  label: string
  percentOff: number
  /** Null means every service. */
  categoryIds: Id[] | null
  /** Last valid day; null never expires. */
  expiresOn: IsoDate | null
}

/** Package coupon rules, matching the old portal's tb_coupon_of_package (PERCENT / FIXED_AMOUNT). */
export type CouponDiscountType = "percent" | "fixed_amount"
/** ONE_PER_USER / NUMBER_OF_USE / UNLIMITED_OF_USE in the old portal. */
export type CouponUseType = "one_per_user" | "number_of_uses" | "unlimited"

/** A code a client types when buying a package. Separate from the booking `Coupon` above. */
export type PackageCoupon = {
  id: Id
  /** Always upper case, unique. */
  code: string
  discountType: CouponDiscountType
  /** Set when discountType is "percent" (1 to 100). */
  percentOff: number | null
  /** Set when discountType is "fixed_amount". Never discounts below $0. */
  amountOffCents: Cents | null
  useType: CouponUseType
  /** Total uses allowed; only for "number_of_uses". */
  maxUses: number | null
  /** Successful package purchases that used this code. */
  timesUsed: number
  /** Clients who have used it; "one_per_user" blocks a second use. */
  redeemedByClientIds: Id[]
  /** Last valid day; null never expires. */
  expiresOn: IsoDate | null
  /** Packages the code works for. The old portal also needed every package to be linked. */
  packageIds: Id[]
  /** Admins turn a coupon off instead of deleting it. */
  active: boolean
  createdAt: IsoDateTime
}

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

export type Role =
  | "client"
  | "front_desk"
  | "groomer"
  | "driver"
  | "manager"
  | "admin"

export type StaffUser = {
  id: Id
  name: string
  email: string
  role: Exclude<Role, "client">
  siteIds: Id[]
  isSharedShopLogin: boolean
  active: boolean
}

export type Address = {
  line1: string
  suburb: string
  postcode: string
  state: "NSW"
}

export type Client = {
  id: Id
  firstName: string
  lastName: string
  email: string
  phone: string
  address: Address
  homeSiteId: Id
  emergencyContact: { name: string; phone: string }
  marketingConsent: boolean
  photoConsent: boolean
  acuityClientId: string
  createdAt: IsoDateTime
  notes: string
  emailVerified?: boolean
  active?: boolean
}

export type IntroStatus = "not_booked" | "booked" | "passed" | "not_suitable"
export type DogSex = "male" | "female"

export type DogFlag = {
  type: "behaviour" | "medical"
  label: string
}

export type DogDocumentKind = "vaccination" | "insurance" | "other"

/** Metadata only. The mock keeps the file preview in this browser session. */
export type DogDocument = {
  id: Id
  kind: DogDocumentKind
  fileName: string
  mimeType: string
  sizeBytes: number
  previewUrl: string | null
  uploadedAt: IsoDateTime
}

export type Dog = {
  id: Id
  clientId: Id
  name: string
  breed: string
  sex: DogSex
  weightKg: number
  birthDate: IsoDate
  desexed: boolean
  medications: string
  fleaTreatment: string
  vet: { clinic: string; phone: string }
  haircutNotes: string
  photoUrl: string | null
  documents: DogDocument[]
  introStatus: IntroStatus
  flags: DogFlag[]
}

// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------

export type BookingStatus =
  | "requested"
  | "confirmed"
  | "checked_in"
  | "ready_for_pickup"
  | "completed"
  | "cancelled"
  | "no_show"

export type BookingSource = "portal" | "acuity_walk_in" | "acuity_phone"

export type BookingAddOn = {
  addOnId: Id
  name: string
  priceCents: Cents
  paymentTiming: AddOnPaymentTiming
}

export type BookingExtra = {
  id: Id
  label: string
  priceCents: Cents
  addedBy: Id
  addedAt: IsoDateTime
}

export type TransportLeg = "pickup" | "dropoff"

export type Booking = {
  id: Id
  reference: string
  groupId: Id
  clientId: Id
  /** Null for classes booked for people (Puppy Yoga). */
  dogId: Id | null
  /** People attending a class; 1 for dog bookings. */
  attendees: number
  siteId: Id
  categoryId: Id
  variantId: Id
  status: BookingStatus
  source: BookingSource
  startAt: IsoDateTime
  endAt: IsoDateTime
  nights: number
  priceCents: Cents
  /** Amount of priceCents covered by a coupon or a package/membership visit. */
  discountCents: Cents
  depositCents: Cents
  addOns: BookingAddOn[]
  extras: BookingExtra[]
  transportLegs: TransportLeg[]
  passRedemptionId: Id | null
  couponCode: string | null
  acuityAppointmentId: string
  acuityCalendarId: string
  formAnswers: Record<string, string>
  groomNotes: string
  /** Session preview of the haircut photo for this visit. */
  haircutPhotoUrl: string | null
  haircutPhotoName: string | null
  extraChargeFlagged: boolean
  createdAt: IsoDateTime
}

export type TripStatus = "pending_pickup" | "picked_up" | "en_route" | "dropped_off" | "completed"

export type BookingGroup = {
  id: Id
  clientId: Id
  bookingIds: Id[]
  isRecurring: boolean
  createdAt: IsoDateTime
}

// ---------------------------------------------------------------------------
// Payments
// ---------------------------------------------------------------------------

export type PaymentType =
  | "deposit"
  | "full"
  | "balance"
  | "extra"
  | "package"
  | "membership_setup"
  | "membership_weekly"
  | "gift_card"
  | "refund"
  /** Any amount charged by staff on the Custom charge screen (old portal: CustomChargeCustomer). */
  | "custom"

export type PaymentStatus =
  | "succeeded"
  | "failed"
  | "requires_action"
  | "pending"
  | "refunded"

/** "wallet" records portal credit applied at checkout, so booking balances stay correct. */
export type PaymentChannel = "online" | "back_office" | "lightspeed_pos" | "payment_link" | "wallet"

export type Payment = {
  id: Id
  /** Null for gift cards bought by someone without an account. */
  clientId: Id | null
  bookingId: Id | null
  type: PaymentType
  status: PaymentStatus
  channel: PaymentChannel
  amountCents: Cents
  stripePaymentIntentId: string | null
  createdBy: Id | null
  createdAt: IsoDateTime
  failureReason: string | null
  /** Written reason for a refund or a custom charge. Other payments leave this unset. */
  note?: string | null
  /** Site the money was taken for. Set on custom charges; booking payments use the booking's site. */
  siteId?: Id | null
}

export type CardBrand = "visa" | "mastercard" | "amex"

export type PaymentMethod = {
  id: Id
  clientId: Id
  stripePaymentMethodId: string
  brand: CardBrand
  last4: string
  expMonth: number
  expYear: number
  isDefault: boolean
  consentVersion: string
  consentAt: IsoDateTime
}

// ---------------------------------------------------------------------------
// Passes, memberships, wallet
// ---------------------------------------------------------------------------

export type PassStatus = "active" | "expired" | "used_up"

export type PackagePass = {
  id: Id
  clientId: Id
  dogIds: Id[]
  productId: Id
  code: string
  visitsTotal: number
  visitsUsed: number
  purchasedAt: IsoDateTime
  expiresAt: IsoDateTime
  status: PassStatus
}

export type MembershipStatus = "active" | "paused" | "pause_requested" | "cancelled" | "payment_failed"

export type Membership = {
  id: Id
  clientId: Id
  dogIds: Id[]
  planId: Id
  code: string
  joinedAt: IsoDateTime
  /** 0 = Sunday … 6 = Saturday; allowance resets on this weekday. */
  resetWeekday: number
  visitsUsedThisWeek: number
  status: MembershipStatus
  nextChargeAt: IsoDateTime | null
  pauseRequest: { from: IsoDate; to: IsoDate; reason: string; proofFileName: string } | null
}

export type WalletEntryType =
  | "credit_issued"
  | "migrated_credit"
  | "gift_card_loaded"
  | "redeemed"
  | "adjustment"
  | "refund_to_wallet"

export type WalletEntry = {
  id: Id
  clientId: Id
  type: WalletEntryType
  amountCents: Cents
  reason: string
  bookingId: Id | null
  createdBy: Id | null
  createdAt: IsoDateTime
}

export type GiftCard = {
  id: Id
  code: string
  amountCents: Cents
  balanceCents: Cents
  purchaserClientId: Id | null
  purchaserName: string
  purchaserEmail: string
  recipientName: string
  recipientEmail: string
  message: string
  redeemedByClientId: Id | null
  createdAt: IsoDateTime
}

/** A secure link to pay one booking's outstanding balance. The token is the access. */
export type PaymentLink = {
  token: string
  bookingId: Id
  clientId: Id
  expiresAt: IsoDateTime
}

export type PurchaseKind = "package" | "membership" | "gift_card"

/** One online purchase of a package, membership or gift card; backs the success page and receipt. */
export type Purchase = {
  id: Id
  kind: PurchaseKind
  clientId: Id | null
  /** The pass, membership or gift card created. */
  referenceId: Id
  paymentId: Id
  amountCents: Cents
  createdAt: IsoDateTime
  /** Package coupon used on this purchase, if any. */
  couponCode?: string | null
  discountCents?: Cents
}

// ---------------------------------------------------------------------------
// Operations: approvals, transport
// ---------------------------------------------------------------------------

export type ApprovalType = "membership_pause" | "package_extension" | "charge_over_limit"
export type ApprovalStatus = "pending" | "approved" | "declined"

export type Approval = {
  id: Id
  type: ApprovalType
  clientId: Id
  siteId: Id
  referenceId: Id
  reason: string
  proofFileName: string
  status: ApprovalStatus
  requestedAt: IsoDateTime
  decidedBy: Id | null
  decidedAt: IsoDateTime | null
}

export type TransportZone = {
  id: Id
  hubSiteId: Id
  name: string
  suburbs: string[]
  pickupWindow?: string
  dropoffWindow?: string
}

// ---------------------------------------------------------------------------
// Integrations and audit
// ---------------------------------------------------------------------------

export type IntegrationProvider =
  | "acuity"
  | "stripe"
  | "xero"
  | "lightspeed"
  | "shopify"
  | "mailchimp"
  | "analytics"
  | "deputy"

export type IntegrationHealth = "healthy" | "degraded" | "down" | "not_connected"

export type Integration = {
  provider: IntegrationProvider
  name: string
  purpose: string
  health: IntegrationHealth
  lastSyncAt: IsoDateTime | null
  failedLast24h: number
  isRequiredAtLaunch: boolean
}

export type SyncEventStatus = "processed" | "failed" | "retrying" | "ignored_duplicate" | "resolved"

export type SyncEvent = {
  id: Id
  provider: IntegrationProvider
  externalEventId: string
  eventType: string
  status: SyncEventStatus
  receivedAt: IsoDateTime
  processedAt: IsoDateTime | null
  retryCount: number
  errorSummary: string | null
  payload: Record<string, unknown>
}

export type AuditAction =
  | "login_on_behalf.start"
  | "login_on_behalf.end"
  | "booking.confirm"
  | "booking.cancel"
  | "payment.charge_balance"
  | "payment.refund"
  | "payment.custom_charge"
  | "wallet.adjust"
  | "membership.pause_approve"
  | "membership.pause_decline"
  | "package.extension_approve"
  | "package.extension_decline"
  | "catalogue.update"
  | "user.role_change"
  | "sync.retry"
  | "sync.resolve"
  | "xero.mapping"
  | "coupon.create"
  | "coupon.update"
  | "coupon.toggle"

/** Placeholder chart-of-accounts rows. Real codes wait on the accountant (OD-02). */
export type XeroMapping = {
  id: Id
  transactionType: string
  accountName: string
  taxRateName: string
  trackingCategory: string
}

export type AuditLog = {
  id: Id
  actorId: Id
  actorRole: Role
  siteId: Id | null
  action: AuditAction
  entityType: string
  entityId: Id
  summary: string
  createdAt: IsoDateTime
}

// ---------------------------------------------------------------------------
// Reporting
// ---------------------------------------------------------------------------

export type DailyMetric = {
  date: IsoDate
  siteId: Id
  serviceLine: ServiceLine
  bookings: number
  dogs: number
  newDogs: number
  revenueCents: Cents
  depositsCents: Cents
  balancesCollectedCents: Cents
  noShows: number
  cancellations: number
}

// ---------------------------------------------------------------------------
// Session (mock auth)
// ---------------------------------------------------------------------------

export type Session = {
  userId: Id
  role: Role
  displayName: string
  siteIds: Id[]
  activeSiteId: Id | null
  impersonatingClientId: Id | null
  email?: string
  emailVerified?: boolean
  active?: boolean
  capabilities?: string[]
}
