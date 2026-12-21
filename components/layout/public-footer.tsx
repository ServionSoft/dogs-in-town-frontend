import Link from "next/link"

import { Logo } from "@/components/shared/logo"
import { PUBLIC_NAV } from "@/lib/navigation"

export function PublicFooter() {
  return (
    <footer className="border-t bg-muted/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:justify-between">
        <div className="flex flex-col gap-2">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">
            Grooming, playcare, adventures and boarding across Sydney.
          </p>
          <p className="text-xs text-muted-foreground">Operated by The Dog&apos;s Group PTY Ltd</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm" aria-label="Footer">
          {PUBLIC_NAV.map((item) => (
            <Link key={item.href} href={item.href} className="text-muted-foreground hover:text-foreground">
              {item.title}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}
