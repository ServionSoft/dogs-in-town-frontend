export type UatSignIn =
  | { kind: "none" }
  | { kind: "staff"; userId: string; name: string }
  | { kind: "client"; portal: boolean }

export type UatStep = { label: string; href: string }

export type UatScript = {
  id: string
  title: string
  signIn: UatSignIn
  scenario: string
  steps: UatStep[]
}

/** Walkthroughs named as FRD §17. Each one opens the pages that demonstrate that scenario in the mock. */
export const UAT_SCRIPTS: UatScript[] = [
  {
    id: "UAT-01",
    title: "New client Intro, pay, appointment",
    signIn: { kind: "none" },
    scenario: "Pass when the intro appointment is on the intro calendar, a Stripe id is stored, and the confirmation is shown. Register, then book the Intro Assessment. Card 4242 succeeds.",
    steps: [
      { label: "Register", href: "/register" },
      { label: "Intro Assessment", href: "/services/intro-assessment" },
      { label: "Book", href: "/book?category=intro-assessment" },
    ],
  },
  {
    id: "UAT-02",
    title: "Playcare with a package redeem",
    signIn: { kind: "client", portal: true },
    scenario: "Pass when the visit is decremented once. On the payment step choose the package. The same visit cannot be redeemed twice.",
    steps: [
      { label: "Playcare", href: "/services/playcare" },
      { label: "Book", href: "/book?category=playcare" },
      { label: "Packages", href: "/account/packages" },
    ],
  },
  {
    id: "UAT-03",
    title: "Two-dog adventure",
    signIn: { kind: "client", portal: true },
    scenario: "Pass when two appointments are created at the two-dog price and a dog of 16 kg or under is blocked. Adventures are for dogs over 16 kg.",
    steps: [
      { label: "Adventures", href: "/services/adventures" },
      { label: "Details (choose dogs)", href: "/book/details" },
    ],
  },
  {
    id: "UAT-04",
    title: "Grooming request, deposit, confirm, extras, charge",
    signIn: { kind: "client", portal: true },
    scenario: "Pass when only the deposit is taken online, confirm notifies the client, the balance charge is audited, and a receipt is recorded. Deposit is $30 per dog. Then switch to Paddington front desk to confirm, add an extra and charge the balance.",
    steps: [
      { label: "Full groom", href: "/services/full-groom" },
      { label: "Front desk requests", href: "/dev/login-as?next=/staff/requests" },
    ],
  },
  {
    id: "UAT-05",
    title: "Boarding deposits",
    signIn: { kind: "client", portal: true },
    scenario: "Pass when the deposit is nights × $60 × dogs and the balance is shown before payment.",
    steps: [
      { label: "Boarding", href: "/services/boarding" },
      { label: "Choose dates", href: "/book/time" },
    ],
  },
  {
    id: "UAT-06",
    title: "Membership, weekly allowance and grooming discount",
    signIn: { kind: "client", portal: true },
    scenario: "Pass when the setup fee and weekly charge are shown, the allowance resets on the joining weekday, and grooming checkout shows the member discount.",
    steps: [
      { label: "Memberships", href: "/memberships" },
      { label: "Account membership", href: "/account/membership" },
      { label: "Book a groom", href: "/services/full-groom" },
    ],
  },
  {
    id: "UAT-07",
    title: "Gift card and wallet redeem",
    signIn: { kind: "client", portal: true },
    scenario: "Pass when the gift card and wallet balances match the ledger. Buy a card, then apply wallet credit at checkout.",
    steps: [
      { label: "Gift cards", href: "/gift-cards" },
      { label: "Wallet", href: "/account/wallet" },
    ],
  },
  {
    id: "UAT-08",
    title: "Acuity walk-in appears in the portal",
    signIn: { kind: "staff", userId: "staff-shop-paddington", name: "Paddington Shop" },
    scenario: "Pass when a booking created in Acuity is visible without typing it again. Seeded walk-ins already sit on Today.",
    steps: [
      { label: "Today", href: "/staff/today" },
      { label: "Bookings", href: "/staff/bookings" },
    ],
  },
  {
    id: "UAT-09",
    title: "Xero reconciliation sample",
    signIn: { kind: "staff", userId: "staff-admin-founder", name: "Founder Admin" },
    scenario: "Pass when takings, fees and refunds match the agreed mapping. The screen is labelled pending accountant approval and nothing is posted.",
    steps: [
      { label: "Xero mapping", href: "/admin/integrations/xero/mapping" },
      { label: "Sync exceptions", href: "/admin/sync-exceptions" },
    ],
  },
  {
    id: "UAT-10",
    title: "Lightspeed payment closes the balance",
    signIn: { kind: "staff", userId: "staff-admin-founder", name: "Founder Admin" },
    scenario: "Pass when a POS payment marks the booking paid and is not posted to Xero twice. Unmatched POS payments are the Lightspeed rows in the exception queue.",
    steps: [
      { label: "Sync exceptions", href: "/admin/sync-exceptions" },
      { label: "Lightspeed", href: "/admin/integrations/lightspeed" },
    ],
  },
  {
    id: "UAT-11",
    title: "Migration dry-run",
    signIn: { kind: "client", portal: true },
    scenario: "Pass when Dogs in Town signs off the counts and balances. This client already has dogs, bookings and passes from the seeded migration.",
    steps: [
      { label: "Account", href: "/account" },
      { label: "Dogs", href: "/account/dogs" },
      { label: "Bookings", href: "/account/bookings" },
    ],
  },
  {
    id: "UAT-12",
    title: "Lapsed clients export",
    signIn: { kind: "staff", userId: "staff-lead-olivia", name: "Olivia Chen" },
    scenario: "Pass when the CSV matches the filter and the thresholds on the rules page change who is listed.",
    steps: [
      { label: "Lapsed clients", href: "/reports/lapsed" },
      { label: "Switch to admin for the thresholds", href: "/dev/login-as?next=/admin/rules" },
    ],
  },
]

export const PAGE_INVENTORY: { group: string; routes: string[] }[] = [
  {
    group: "Public",
    routes: ["/", "/services", "/services/[category]", "/locations", "/packages", "/memberships", "/gift-cards", "/book", "/book/appointment", "/book/site", "/book/time", "/book/details", "/book/payment", "/book/confirmed/[groupId]", "/book/requested/[groupId]", "/book/error", "/purchase/success/[id]", "/pay/[token]"],
  },
  {
    group: "Auth",
    routes: ["/login", "/login/verify", "/register", "/claim", "/forgot-password", "/reset-password"],
  },
  {
    group: "Account",
    routes: ["/account", "/account/dogs", "/account/dogs/new", "/account/dogs/[id]", "/account/bookings", "/account/bookings/[id]", "/account/bookings/[id]/cancel", "/account/bookings/[id]/reschedule", "/account/packages", "/account/membership", "/account/wallet", "/account/receipts", "/account/receipts/[id]", "/account/payment-methods", "/account/profile"],
  },
  {
    group: "Front desk and staff",
    routes: ["/staff/today", "/staff/bookings", "/staff/bookings/[id]", "/staff/requests", "/staff/grooming", "/staff/grooming/[id]", "/staff/transport", "/staff/clients", "/staff/clients/[id]", "/staff/dogs/[id]", "/staff/approvals", "/staff/adjustments"],
  },
  {
    group: "Admin",
    routes: ["/admin/sites", "/admin/categories", "/admin/services", "/admin/services/[id]", "/admin/add-ons", "/admin/packages", "/admin/memberships", "/admin/gift-cards", "/admin/forms", "/admin/terms", "/admin/rules", "/admin/transport-zones", "/admin/users", "/admin/integrations", "/admin/integrations/[provider]", "/admin/integrations/xero/mapping", "/admin/sync-exceptions", "/admin/audit"],
  },
  {
    group: "Reports",
    routes: ["/reports", "/reports/lapsed", "/reports/inactive-packages", "/reports/memberships", "/reports/retention", "/reports/no-shows", "/reports/intro-conversion", "/reports/deposits"],
  },
  {
    group: "Demo and system",
    routes: ["/dev/demo", "/dev/login-as", "/dev/ui", "/403", "/maintenance"],
  },
]
