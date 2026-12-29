import type { Cents, IsoDate, IsoDateTime, PaymentType } from "@/lib/types"

const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  deposit: "Deposit",
  full: "Full payment",
  balance: "Balance",
  extra: "Extra",
  package: "Package",
  membership_setup: "Membership setup",
  membership_weekly: "Membership weekly",
  gift_card: "Gift card",
  refund: "Refund",
  custom: "Custom charge",
}

export let BUSINESS_TIME_ZONE = "Australia/Sydney"
let LOCALE = "en-AU"
let CURRENCY = "AUD"

let currencyFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
})

let wholeCurrencyFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  maximumFractionDigits: 0,
})

export function applyPublicSettings(settings: { timezone?: string; locale?: string; currency?: string }) {
  BUSINESS_TIME_ZONE = settings.timezone || BUSINESS_TIME_ZONE
  LOCALE = settings.locale || LOCALE
  CURRENCY = settings.currency || CURRENCY
  currencyFormatter = new Intl.NumberFormat(LOCALE, { style: "currency", currency: CURRENCY })
  wholeCurrencyFormatter = new Intl.NumberFormat(LOCALE, { style: "currency", currency: CURRENCY, maximumFractionDigits: 0 })
}

export function formatMoney(cents: Cents, options?: { whole?: boolean }) {
  const dollars = cents / 100
  if (options?.whole && Number.isInteger(dollars)) {
    return wholeCurrencyFormatter.format(dollars)
  }
  return currencyFormatter.format(dollars)
}

function formatInZone(value: IsoDateTime, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: BUSINESS_TIME_ZONE,
    ...options,
  }).format(new Date(value))
}

export function formatDate(value: IsoDateTime | IsoDate) {
  return formatInZone(toDateTime(value), {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export function formatDateLong(value: IsoDateTime | IsoDate) {
  return formatInZone(toDateTime(value), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}

export function formatWeekday(value: IsoDateTime | IsoDate) {
  return formatInZone(toDateTime(value), { weekday: "long" })
}

export function formatTime(value: IsoDateTime) {
  return formatInZone(value, { hour: "numeric", minute: "2-digit" })
}

export function formatDateTime(value: IsoDateTime) {
  return `${formatDate(value)}, ${formatTime(value)}`
}

/** Calendar date (YYYY-MM-DD) of an instant, in Sydney time. */
export function toSydneyDate(value: IsoDateTime | Date): IsoDate {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(typeof value === "string" ? new Date(value) : value)
  return parts
}

export function todaySydney(): IsoDate {
  return toSydneyDate(new Date())
}

function toDateTime(value: IsoDateTime | IsoDate) {
  return value.length === 10 ? `${value}T12:00:00+10:00` : value
}

export function formatWeightBand(minKg: number, maxKg: number | null) {
  if (maxKg === null) return `${minKg}+ kg`
  if (minKg === 0) return `up to ${maxKg} kg`
  return `${minKg}–${maxKg} kg`
}

export function formatAttendees(count: number) {
  return `${count} ${count === 1 ? "person" : "people"}`
}

export function formatPaymentType(type: PaymentType | string) {
  return PAYMENT_TYPE_LABELS[type as PaymentType] ?? type.replaceAll("_", " ")
}

export function ageInYears(birthDate: IsoDate, onDate: IsoDate = todaySydney()) {
  const [by, bm, bd] = birthDate.split("-").map(Number)
  const [ty, tm, td] = onDate.split("-").map(Number)
  let age = ty - by
  if (tm < bm || (tm === bm && td < bd)) age -= 1
  return age
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}
