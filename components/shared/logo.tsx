import Image from "next/image"
import Link from "next/link"

import { cn } from "@/lib/utils"

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center", className)}>
      <Image
        src="/brand/banner.jpeg"
        alt="Dogs in Town"
        width={492}
        height={226}
        priority
        className="h-10 w-auto max-w-full object-contain"
      />
    </Link>
  )
}
