"use client"

import { MenuIcon } from "lucide-react"
import Link from "next/link"

import { ExternalSiteLinks } from "@/components/layout/external-site-links"
import { NotificationBell } from "@/components/layout/notification-bell"
import { SignOutButton } from "@/components/layout/sign-out-button"
import { Logo } from "@/components/shared/logo"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useSession } from "@/hooks/use-session"
import { homeForRole, PUBLIC_NAV, SIGN_IN_PATH } from "@/lib/navigation"

export function PublicHeader() {
  const { session, ready } = useSession()

  const accountAction = !ready ? null : session ? (
    <div className="flex flex-col gap-2 md:flex-row md:items-center">
      <NotificationBell href={session.role === "client" ? "/account/notifications" : "/staff/notifications"} />
      <Button nativeButton={false} render={<Link href={homeForRole(session.role)} />}>
        {session.role === "client" ? "My account" : "Back office"}
      </Button>
      <SignOutButton />
    </div>
  ) : (
    <Button variant="outline" nativeButton={false} render={<Link href={SIGN_IN_PATH} />}>
      Sign in
    </Button>
  )

  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
        <Logo />
        <nav className="hidden flex-1 items-center gap-1 lg:flex" aria-label="Main">
          {PUBLIC_NAV.map((item) => (
            <Button key={item.href} variant="ghost" nativeButton={false} render={<Link href={item.href} />}>
              {item.title}
            </Button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ExternalSiteLinks shopOnly className="hidden md:flex lg:hidden" />
          <ExternalSiteLinks className="hidden lg:flex" />
          <div className="hidden lg:block">{accountAction}</div>
          <Sheet>
            <SheetTrigger
              render={<Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" />}
            >
              <MenuIcon />
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-1 px-4" aria-label="Mobile">
                {PUBLIC_NAV.map((item) => (
                  <Button
                    key={item.href}
                    variant="ghost"
                    className="justify-start"
                    nativeButton={false}
                    render={<Link href={item.href} />}
                  >
                    {item.title}
                  </Button>
                ))}
                <div className="pt-2">{accountAction}</div>
                <ExternalSiteLinks className="flex-col items-start pt-2" />
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
