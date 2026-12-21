import { PlannedRoutePage } from "@/components/shared/planned-route-page"

export default async function AccountPlannedPage({ params }: PageProps<"/account/[...slug]">) {
  const { slug } = await params
  return <PlannedRoutePage segments={["account", ...slug]} />
}
