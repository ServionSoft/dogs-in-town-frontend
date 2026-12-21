import { CalendarXIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Booking problem" }

type Recovery = { title: string; description: string; action: string; href: string }

const RECOVERY: Record<string, Recovery> = {
  SLOT_UNAVAILABLE: {
    title: "That time was just taken",
    description: "Someone booked it while you were checking out. You haven't been charged.",
    action: "Choose another time",
    href: "/book/time",
  },
  DOG_NOT_ELIGIBLE: {
    title: "A dog can't join this booking",
    description: "Their details changed since you started. You haven't been charged.",
    action: "Review your dogs",
    href: "/book/details",
  },
  DOG_NOT_FOUND: {
    title: "A dog is no longer on your account",
    description: "Choose your dogs again. You haven't been charged.",
    action: "Review your dogs",
    href: "/book/details",
  },
  SIZE_MISMATCH: {
    title: "The size doesn't match your dog",
    description: "Grooming is priced by weight. Choose the size that fits. You haven't been charged.",
    action: "Change size",
    href: "/book/appointment",
  },
  SITE_UNAVAILABLE: {
    title: "This location can't take the booking",
    description: "Choose another location. You haven't been charged.",
    action: "Choose a location",
    href: "/book/site",
  },
  ADD_ON_UNAVAILABLE: {
    title: "An extra is no longer available",
    description: "Update your extras. You haven't been charged.",
    action: "Review extras",
    href: "/book/time",
  },
  CONSENT_REQUIRED: {
    title: "Please accept the terms",
    description: "We need your consent before taking payment.",
    action: "Review terms",
    href: "/book/details",
  },
}

const FALLBACK: Recovery = {
  title: "Something went wrong with your booking",
  description: "You haven't been charged. Please try again, or message us on WhatsApp and we'll help.",
  action: "Back to payment",
  href: "/book/payment",
}

export default async function BookingErrorPage({ searchParams }: PageProps<"/book/error">) {
  const { code } = await searchParams
  const recovery = (typeof code === "string" && RECOVERY[code]) || FALLBACK
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-16">
      <EmptyState
        icon={CalendarXIcon}
        title={recovery.title}
        description={recovery.description}
        action={
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button render={<Link href={recovery.href} />} nativeButton={false}>
              {recovery.action}
            </Button>
            <Button variant="outline" render={<Link href="/book" />} nativeButton={false}>
              Start again
            </Button>
          </div>
        }
      />
    </div>
  )
}
