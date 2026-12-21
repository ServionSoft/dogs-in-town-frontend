export function downloadCsv(filename: string, headers: string[], rows: (string | number | null)[][]) {
  const cell = (value: string | number | null) => `"${String(value ?? "").replaceAll('"', '""')}"`
  const body = [headers, ...rows].map((row) => row.map(cell).join(",")).join("\n")
  const url = URL.createObjectURL(new Blob([body], { type: "text/csv;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
