"use client"

import { DownloadIcon } from "lucide-react"

import { downloadCsv } from "@/components/reports/csv"
import { FunnelChart } from "@/components/reports/funnel"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { getReportIntro } from "@/lib/api/reports"
import { useReport } from "./report-context"

export function IntroReport() {
  const report = useReport("intro", getReportIntro)
  return (
    <div className="flex flex-col gap-6">
      <QueryState data={report.data} loading={report.loading} error={report.error} onRetry={report.reload}>
        {(data) => (
          <>
            <PageHeader
              title="Intro conversion"
              description="Dogs with an intro in the selected dates, then a later visit, then a visit after that."
              actions={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadCsv(
                      "intro-conversion.csv",
                      ["Step", "Count", "Previous"],
                      data.steps.map((step) => [step.label, step.count, step.previousCount])
                    )
                  }
                >
                  <DownloadIcon data-icon="inline-start" />
                  Export CSV
                </Button>
              }
            />
            <FunnelChart steps={data.steps} />
          </>
        )}
      </QueryState>
    </div>
  )
}
