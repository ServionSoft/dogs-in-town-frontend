import type { IsoDateTime } from "@/lib/types"

export type CalendarEvent = {
  uid: string
  title: string
  startAt: IsoDateTime
  endAt: IsoDateTime
  location: string
  description: string
}

function icsDate(value: IsoDateTime) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
}

/** RFC 5545 text escaping. */
function icsText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1")
}

export function buildIcs(events: CalendarEvent[]) {
  const stamp = icsDate(new Date().toISOString())
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Dogs in Town//Booking Portal//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...events.flatMap((event) => [
      "BEGIN:VEVENT",
      `UID:${event.uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsDate(event.startAt)}`,
      `DTEND:${icsDate(event.endAt)}`,
      `SUMMARY:${icsText(event.title)}`,
      `LOCATION:${icsText(event.location)}`,
      `DESCRIPTION:${icsText(event.description)}`,
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ]
  return `${lines.join("\r\n")}\r\n`
}

export function downloadIcs(fileName: string, events: CalendarEvent[]) {
  const url = URL.createObjectURL(new Blob([buildIcs(events)], { type: "text/calendar;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
