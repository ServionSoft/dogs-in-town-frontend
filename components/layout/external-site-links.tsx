import { GlobeIcon, StoreIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const LINKS = [
  { title: "Home Page", href: process.env.NEXT_PUBLIC_MAIN_SITE_URL, icon: GlobeIcon },
  { title: "Shop Online", href: process.env.NEXT_PUBLIC_SHOP_URL, icon: StoreIcon },
]

export function ExternalSiteLinks({ className, shopOnly = false }: { className?: string; shopOnly?: boolean }) {
  const links = LINKS.filter((link) => link.href && (!shopOnly || link.title === "Shop Online"))
  if (links.length === 0) return null
  return (
    <div className={cn("flex gap-2", className)}>
      {links.map(({ title, href, icon: Icon }) => (
        <Button key={title} variant="outline" size="sm" nativeButton={false} render={<a href={href} />}>
          <Icon data-icon="inline-start" />
          {title}
        </Button>
      ))}
    </div>
  )
}
