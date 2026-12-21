import {
  CalendarClockIcon,
  CalendarIcon,
  ClipboardListIcon,
  CreditCardIcon,
  HomeIcon,
  MapPinIcon,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { Fragment } from "react"

import { BOOKING_STEPS, type StepKey } from "@/lib/booking/draft"
import { cn } from "@/lib/utils"

const STEP_ICONS: Record<StepKey, LucideIcon> = {
  service: HomeIcon,
  appointment: CalendarIcon,
  site: MapPinIcon,
  time: CalendarClockIcon,
  details: ClipboardListIcon,
  payment: CreditCardIcon,
}

/** Earlier steps link back so clients can change a choice; later steps stay plain until reached. */
export function BookingBreadcrumb({ current }: { current: number }) {
  return (
    <nav aria-label="Booking steps">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        {BOOKING_STEPS.map((step, index) => {
          const Icon = STEP_ICONS[step.key]
          const content = (
            <>
              <Icon className="size-4" aria-hidden />
              {step.label}
            </>
          )
          return (
            <Fragment key={step.key}>
              {index > 0 ? (
                <li className="text-muted-foreground" aria-hidden>
                  /
                </li>
              ) : null}
              <li aria-current={index === current ? "step" : undefined}>
                {index < current ? (
                  <Link href={step.path} className="flex items-center gap-1.5 text-primary hover:underline">
                    {content}
                  </Link>
                ) : (
                  <span
                    className={cn(
                      "flex items-center gap-1.5",
                      index === current ? "font-semibold text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {content}
                  </span>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
