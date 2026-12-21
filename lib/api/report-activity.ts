import { request } from "@/lib/api/client"
import {
  bookingsIn,
  openReport,
  shortLabel,
  weekStart,
  type ReportQueryInput,
  type ReportWindow,
} from "@/lib/api/report-query"
import { SERVICE_LINE_LABELS } from "@/lib/catalogue-display"
import { addDays } from "@/lib/dates"
import { toSydneyDate } from "@/lib/format"
import { getDb } from "@/lib/mock/db"
import type { IsoDate, ServiceLine } from "@/lib/types"

function lineOf(categoryId: string) {
  return getDb().categories.find((category) => category.id === categoryId)?.serviceLine
}

function dogWeeks(window: ReportWindow, from: IsoDate, to: IsoDate) {
  const grouped = new Map<string, Map<ServiceLine, Set<string>>>()
  for (const booking of bookingsIn(window, from, addDays(to, 7), true)) {
    if (!booking.dogId) continue
    const line = lineOf(booking.categoryId)
    if (!line) continue
    const week = weekStart(toSydneyDate(booking.startAt))
    const lines = grouped.get(week) ?? new Map<ServiceLine, Set<string>>()
    const dogs = lines.get(line) ?? new Set<string>()
    dogs.add(booking.dogId)
    lines.set(line, dogs)
    grouped.set(week, lines)
  }
  return grouped
}

function rateAt(grouped: ReturnType<typeof dogWeeks>, week: IsoDate, line?: ServiceLine) {
  const current = grouped.get(week)
  const next = grouped.get(addDays(week, 7))
  if (!current) return null
  let base = 0
  let kept = 0
  for (const [key, dogs] of current) {
    if (line && key !== line) continue
    base += dogs.size
    const later = next?.get(key)
    if (!later) continue
    for (const dogId of dogs) if (later.has(dogId)) kept += 1
  }
  if (base === 0) return null
  return Math.round((kept / base) * 1000) / 10
}

function weekKeys(from: IsoDate, to: IsoDate) {
  const keys: IsoDate[] = []
  for (let date = weekStart(from); date <= to; date = addDays(date, 7)) {
    if (addDays(date, 7) <= to) keys.push(date)
  }
  return keys
}

function average(values: (number | null)[]) {
  const present = values.filter((value): value is number => value !== null)
  if (present.length === 0) return 0
  return Math.round((present.reduce((sum, value) => sum + value, 0) / present.length) * 10) / 10
}

export function getReportRetention(input: ReportQueryInput) {
  return request(() => {
    const window = openReport(input)
    const currentDogs = dogWeeks(window, window.from, window.to)
    const previousDogs = window.compare ? dogWeeks(window, window.previousFrom, window.previousTo) : null
    const keys = weekKeys(window.from, window.to)
    const previousKeys = window.compare ? weekKeys(window.previousFrom, window.previousTo) : []
    const lines = (Object.keys(SERVICE_LINE_LABELS) as ServiceLine[]).filter((line) => {
      if (window.serviceLines && !window.serviceLines.includes(line)) return false
      return keys.some((key) => currentDogs.get(key)?.has(line))
    })
    const visits = bookingsIn(window, window.from, window.to, true).filter((booking) => booking.dogId)
    const previousVisits = window.compare
      ? bookingsIn(window, window.previousFrom, window.previousTo, true).filter((booking) => booking.dogId)
      : []
    const frequency = (rows: typeof visits) => {
      const dogs = new Set(rows.map((row) => row.dogId))
      return dogs.size === 0 ? 0 : Math.round((rows.length / dogs.size) * 10) / 10
    }
    const counted = new Map<string, { name: string; owner: string; bookings: number; lines: Map<ServiceLine, number> }>()
    const dogs = new Map(getDb().dogs.map((dog) => [dog.id, dog]))
    const clients = new Map(getDb().clients.map((client) => [client.id, client]))
    for (const booking of visits) {
      const dog = booking.dogId ? dogs.get(booking.dogId) : undefined
      const client = dog ? clients.get(dog.clientId) : undefined
      const line = lineOf(booking.categoryId)
      if (!dog || !client || !line) continue
      const row = counted.get(dog.id) ?? {
        name: dog.name,
        owner: `${client.firstName} ${client.lastName}`,
        bookings: 0,
        lines: new Map<ServiceLine, number>(),
      }
      row.bookings += 1
      row.lines.set(line, (row.lines.get(line) ?? 0) + 1)
      counted.set(dog.id, row)
    }
    return {
      compare: window.compare,
      frequency: frequency(visits),
      previousFrequency: window.compare ? frequency(previousVisits) : null,
      series: keys.map((key, index) => {
        const point: Record<string, string | number | null> = {
          label: shortLabel(key),
          rate: rateAt(currentDogs, key) ?? 0,
          previousRate: previousKeys[index] && previousDogs ? rateAt(previousDogs, previousKeys[index]) : null,
        }
        for (const line of lines) {
          point[line] = rateAt(currentDogs, key, line) ?? 0
          point[`previous_${line}`] = previousKeys[index] && previousDogs ? (rateAt(previousDogs, previousKeys[index], line) ?? 0) : null
        }
        return point
      }),
      byLine: lines.map((line) => ({
        line,
        label: SERVICE_LINE_LABELS[line],
        rate: average(keys.map((key) => rateAt(currentDogs, key, line))),
        previousRate: window.compare ? average(previousKeys.map((key) => rateAt(previousDogs!, key, line))) : null,
      })),
      dogs: [...counted.entries()]
        .sort((a, b) => b[1].bookings - a[1].bookings)
        .slice(0, 10)
        .map(([id, row]) => ({
          id,
          dogName: row.name,
          ownerName: row.owner,
          bookings: row.bookings,
          service: SERVICE_LINE_LABELS[[...row.lines.entries()].sort((a, b) => b[1] - a[1])[0][0]],
        })),
    }
  })
}

function cohort(window: ReportWindow, from: IsoDate, to: IsoDate) {
  if (window.serviceLines && !window.serviceLines.includes("intro")) {
    return { intro: 0, second: 0, retained: 0 }
  }
  const intros = bookingsIn({ ...window, serviceLines: ["intro"] }, from, to, true).filter((booking) => booking.dogId)
  const first = new Map<string, string>()
  for (const booking of intros) {
    const dogId = booking.dogId as string
    const existing = first.get(dogId)
    if (!existing || booking.startAt < existing) first.set(dogId, booking.startAt)
  }
  let second = 0
  let retained = 0
  for (const [dogId, introAt] of first) {
    const later = getDb()
      .bookings.filter((booking) => {
        if (booking.dogId !== dogId || booking.startAt <= introAt || !booking.dogId) return false
        if (booking.status === "cancelled" || booking.status === "no_show" || booking.status === "requested") return false
        return lineOf(booking.categoryId) !== "intro"
      })
      .sort((a, b) => a.startAt.localeCompare(b.startAt))
    if (later.length === 0) continue
    second += 1
    if (later.length >= 2) retained += 1
  }
  return { intro: first.size, second, retained }
}

export function getReportIntro(input: ReportQueryInput) {
  return request(() => {
    const window = openReport(input)
    const current = cohort(window, window.from, window.to)
    const previous = window.compare ? cohort(window, window.previousFrom, window.previousTo) : null
    const steps = [
      ["Intro", current.intro, previous?.intro ?? null],
      ["Second visit", current.second, previous?.second ?? null],
      ["Retained", current.retained, previous?.retained ?? null],
    ] as const
    return {
      compare: window.compare,
      steps: steps.map(([label, count, previousCount]) => ({ label, count, previousCount })),
    }
  })
}
