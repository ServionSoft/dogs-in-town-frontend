"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { SignOutButton } from "@/components/layout/sign-out-button"
import { buttonVariants } from "@/components/ui/button"
import { ACCOUNT_NAV, isActivePath } from "@/lib/navigation"
import { cn } from "@/lib/utils"

export function AccountNav() {
  const pathname = usePathname()
  return (
    <nav
      aria-label="Account"
      className="flex max-w-full gap-1 overflow-x-auto pb-1 md:sticky md:top-20 md:flex-col md:overflow-visible md:pb-0"
    >
      {ACCOUNT_NAV.map((item) => {
        const active = isActivePath(pathname, item.href)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              buttonVariants({ variant: active ? "secondary" : "ghost" }),
              "shrink-0 justify-start"
            )}
          >
            <item.icon data-icon="inline-start" />
            {item.title}
          </Link>
        )
      })}
      <SignOutButton className="shrink-0 text-muted-foreground md:mt-4" />
    </nav>
  )
}
