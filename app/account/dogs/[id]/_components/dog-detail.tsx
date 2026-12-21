"use client"

import { DogDocuments } from "@/components/dogs/dog-documents"
import { DogProfileForm } from "@/components/dogs/dog-profile-form"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { useApi } from "@/hooks/use-api"
import { getDog, getMyAccount } from "@/lib/api/clients"

export function DogDetail({ dogId }: { dogId: string }) {
  const dog = useApi(`dog:${dogId}`, () => getDog(dogId))
  const account = useApi("my-account", getMyAccount)

  return (
    <QueryState data={dog.data} loading={dog.loading} error={dog.error} onRetry={dog.reload}>
      {(loaded) => (
        <div className="flex flex-col gap-6">
          <PageHeader title={loaded.name} description={`${loaded.breed} · ${loaded.weightKg} kg`} />
          <QueryState data={account.data} loading={account.loading} error={account.error} onRetry={account.reload}>
            {(data) => (
              <>
                <DogProfileForm
                  dog={loaded}
                  emergencyContact={data.client.emergencyContact}
                  onSaved={() => {
                    dog.reload()
                  }}
                />
                <DogDocuments dog={loaded} onChanged={dog.reload} />
              </>
            )}
          </QueryState>
        </div>
      )}
    </QueryState>
  )
}
