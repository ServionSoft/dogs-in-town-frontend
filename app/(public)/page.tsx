import { ArrowRightIcon } from "lucide-react"
import Link from "next/link"

import { ServiceCatalogue } from "@/app/(public)/_components/service-catalogue"
import { PageContainer } from "@/components/layout/page-container"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export default function HomePage() {
  return (
    <PageContainer className="gap-12 py-12">
      <section className="flex flex-col items-start gap-4">
        <Badge variant="secondary">Sydney · 5 locations</Badge>
        <h1 className="max-w-2xl font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
          Grooming, playcare and adventures for city dogs
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Book online in a few minutes. Pay a deposit or in full, and manage packages, memberships and
          your dog&apos;s details from your account.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="lg" nativeButton={false} render={<Link href="/book" />}>
            Book now
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
          <Button size="lg" variant="outline" nativeButton={false} render={<Link href="/packages" />}>
            View packages
          </Button>
        </div>
      </section>

      <ServiceCatalogue />
    </PageContainer>
  )
}
