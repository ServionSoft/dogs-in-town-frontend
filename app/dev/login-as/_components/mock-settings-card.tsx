"use client"

import { useState } from "react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { useSession } from "@/hooks/use-session"
import { getMockSettings, setMockSettings, type MockSettings } from "@/lib/api/client"

const LATENCY_OPTIONS = [
  { value: "0", label: "None" },
  { value: "350", label: "Normal (350 ms)" },
  { value: "1200", label: "Slow (1.2 s)" },
  { value: "3000", label: "Very slow (3 s)" },
]

export function MockSettingsCard() {
  const { ready } = useSession()
  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle>Fake API settings</CardTitle>
        <CardDescription>Use these to check loading and error states.</CardDescription>
      </CardHeader>
      <CardContent>{ready ? <SettingsForm /> : <Skeleton className="h-28 w-full" />}</CardContent>
    </Card>
  )
}

function SettingsForm() {
  const [settings, setSettings] = useState<MockSettings>(getMockSettings)

  function update(next: MockSettings) {
    setSettings(next)
    setMockSettings(next)
  }

  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="mock-latency">Response delay</FieldLabel>
        <Select
          items={LATENCY_OPTIONS}
          value={String(settings.latencyMs)}
          onValueChange={(value) => update({ ...settings, latencyMs: Number(value ?? 0) })}
        >
          <SelectTrigger id="mock-latency" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LATENCY_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field orientation="horizontal">
        <Switch
          id="mock-failures"
          checked={settings.simulateFailures}
          onCheckedChange={(checked) => update({ ...settings, simulateFailures: checked })}
        />
        <FieldContent>
          <FieldLabel htmlFor="mock-failures">Fail every request</FieldLabel>
          <FieldDescription>Shows each page&apos;s error and retry state.</FieldDescription>
        </FieldContent>
      </Field>
    </FieldGroup>
  )
}
