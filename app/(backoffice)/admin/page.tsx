"use client"

import { SectionRedirect } from "@/components/layout/section-redirect"
import { useSession } from "@/hooks/use-session"
import { can } from "@/lib/permissions"

import { AdminOverview } from "./_components/admin-overview"

export default function AdminIndexPage() {
  const { session } = useSession()
  if (session && can(session.role, "catalogue.manage")) return <AdminOverview />
  return <SectionRedirect prefix="/admin" />
}
