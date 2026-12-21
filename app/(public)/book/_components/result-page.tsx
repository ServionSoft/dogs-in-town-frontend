"use client"

import { BookingResultView } from "@/components/booking/booking-result-view"
import { RequireSession } from "@/components/layout/require-session"
import { canActAsClient } from "@/lib/permissions"

export function ResultPage({ groupId, kind }: { groupId: string; kind: "confirmed" | "requested" }) {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10">
      <RequireSession allow={canActAsClient}>
        <BookingResultView groupId={groupId} kind={kind} />
      </RequireSession>
    </div>
  )
}
