import { PlannedRoutePage } from "@/components/shared/planned-route-page"

export default async function PublicPlannedPage({ params }: PageProps<"/[...slug]">) {
  const { slug } = await params
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PlannedRoutePage segments={slug} />
    </div>
  )
}
