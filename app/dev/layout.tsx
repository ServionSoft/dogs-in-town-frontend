import Link from "next/link"
import { notFound } from "next/navigation"

import { Logo } from "@/components/shared/logo"
import { Badge } from "@/components/ui/badge"

export default function DevLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound()
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Logo />
          <Badge variant="warning">Developer tools</Badge>
          <nav className="ml-auto flex gap-4 text-sm" aria-label="Developer">
            <Link className="underline-offset-4 hover:underline" href="/dev/demo">
              Demo guide
            </Link>
            <Link className="underline-offset-4 hover:underline" href="/dev/login-as">
              Sign in as
            </Link>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
    </div>
  )
}
