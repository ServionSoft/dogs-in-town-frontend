"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useState } from "react"

import { apiGet } from "@/lib/api/http"
import { cn } from "@/lib/utils"

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  const [src, setSrc] = useState("/brand/banner.jpeg")
  const [alt, setAlt] = useState("Dogs in Town")

  useEffect(() => {
    void apiGet<{ businessName: string; logoUrl: string | null }>("/api/v1/settings")
      .then((settings) => {
        if (settings.logoUrl) setSrc(settings.logoUrl)
        if (settings.businessName) setAlt(settings.businessName)
      })
      .catch(() => undefined)
  }, [])

  return (
    <Link href={href} className={cn("flex items-center", className)}>
      <Image
        src={src}
        alt={alt}
        width={492}
        height={226}
        priority
        unoptimized={src.startsWith("http")}
        className="h-10 w-auto max-w-full object-contain"
      />
    </Link>
  )
}
