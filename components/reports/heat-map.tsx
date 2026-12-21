const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]
const DAYS: { day: number; label: string }[] = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 0, label: "Sun" },
]

export function HeatMap({ title, cells }: { title: string; cells: { weekday: number; hour: number; count: number }[] }) {
  const max = Math.max(1, ...cells.map((cell) => cell.count))
  const lookup = new Map(cells.map((cell) => [`${cell.weekday}-${cell.hour}`, cell.count]))
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">{title}</h3>
      <div className="grid grid-cols-[2.5rem_repeat(7,minmax(1.75rem,1fr))] gap-1 text-xs">
        <span />
        {DAYS.map((day) => (
          <span key={day.label} className="text-center text-muted-foreground">
            {day.label}
          </span>
        ))}
        {HOURS.flatMap((hour) => [
          <span key={`hour-${hour}`} className="self-center text-muted-foreground">
            {hour}
          </span>,
          ...DAYS.map((day) => {
            const count = lookup.get(`${day.day}-${hour}`) ?? 0
            const opacity = count === 0 ? 0.08 : 0.2 + (count / max) * 0.8
            return (
              <span
                key={`${day.day}-${hour}`}
                title={`${count} bookings`}
                className="h-6 rounded-sm bg-chart-1"
                style={{ opacity }}
              />
            )
          }),
        ])}
      </div>
    </div>
  )
}
