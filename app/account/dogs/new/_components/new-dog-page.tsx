"use client"

import { useRouter } from "next/navigation"

import { DogProfileForm } from "@/components/dogs/dog-profile-form"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { useApi } from "@/hooks/use-api"
import { getMyAccount } from "@/lib/api/clients"

export function NewDogPage() {
  const router = useRouter()
  const account = useApi("my-account", getMyAccount)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Add a dog" description="New dogs need an Intro Assessment before group care." />
      <QueryState data={account.data} loading={account.loading} error={account.error} onRetry={account.reload}>
        {(data) => (
          <DogProfileForm
            emergencyContact={data.client.emergencyContact}
            onSaved={(dog) => router.push(`/account/dogs/${dog.id}`)}
          />
        )}
      </QueryState>
    </div>
  )
}
