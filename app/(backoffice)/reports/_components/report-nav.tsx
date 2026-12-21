"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

const ITEMS = [
  ["/reports", "Overview"],
  ["/reports/lapsed", "Lapsed clients"],
  ["/reports/inactive-packages", "Inactive packages"],
  ["/reports/memberships", "Memberships"],
  ["/reports/retention", "Retention"],
  ["/reports/no-shows", "No-shows"],
  ["/reports/intro-conversion", "Intro conversion"],
  ["/reports/deposits", "Deposits"],
] as const

export function ReportNav() {
  const pathname = usePathname()
  return (
    <nav className="flex gap-2 overflow-x-auto pb-1">
      {ITEMS.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "rounded-full border px-3 py-1 text-sm whitespace-nowrap",
            pathname === href ? "border-primary bg-primary text-primary-foreground" : "bg-background"
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
