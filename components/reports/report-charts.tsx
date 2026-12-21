"use client"

import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

type Point = Record<string, string | number | null>
type Series = { key: string; label: string; color: string; dashed?: boolean }

export function ReportLineChart({
  data,
  series,
  format,
}: {
  data: Point[]
  series: Series[]
  format?: (value: number) => string
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: 8, right: 8, top: 8 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" minTickGap={28} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} tickLine={false} axisLine={false} />
          <YAxis width={56} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={format} />
          <Tooltip formatter={(value) => (format ? format(Number(value)) : String(value ?? ""))} />
          <Legend />
          {series.map((item) => (
            <Line
              key={item.key}
              type="monotone"
              dataKey={item.key}
              name={item.label}
              stroke={item.color}
              strokeWidth={2}
              strokeDasharray={item.dashed ? "5 4" : undefined}
              dot={false}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function ReportBarChart({
  data,
  series,
  format,
}: {
  data: Point[]
  series: Series[]
  format?: (value: number) => string
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: 8, right: 8, top: 8 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} tickLine={false} axisLine={false} interval={0} />
          <YAxis width={56} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={format} />
          <Tooltip formatter={(value) => (format ? format(Number(value)) : String(value ?? ""))} />
          <Legend />
          {series.map((item) => (
            <Bar key={item.key} dataKey={item.key} name={item.label} fill={item.color} radius={4} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export const CURRENT_SERIES = "var(--chart-1)"
export const PREVIOUS_SERIES = "var(--chart-2)"

export function periodSeries(compare: boolean, currentKey: string, previousKey: string) {
  return [
    { key: currentKey, label: "This period", color: CURRENT_SERIES },
    ...(compare ? [{ key: previousKey, label: "Previous period", color: PREVIOUS_SERIES }] : []),
  ]
}

const LINE_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--primary)", "var(--foreground)"]

export function serviceSeries(
  lines: { line: string; label: string }[],
  compare: boolean,
  keyFor: (line: string) => string,
  previousKeyFor: (line: string) => string
) {
  return lines.flatMap((line, index) => {
    const color = LINE_COLORS[index % LINE_COLORS.length]
    return [
      { key: keyFor(line.line), label: line.label, color },
      ...(compare ? [{ key: previousKeyFor(line.line), label: `${line.label} previous`, color, dashed: true }] : []),
    ]
  })
}
