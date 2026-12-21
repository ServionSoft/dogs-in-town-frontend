import { CircleCheckIcon } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function RulesCard({ title = "Good to know", rules }: { title?: string; rules: string[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-2 text-sm">
          {rules.map((rule) => (
            <li key={rule} className="flex gap-2">
              <CircleCheckIcon className="mt-0.5 size-4 shrink-0 text-primary" />
              {rule}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
