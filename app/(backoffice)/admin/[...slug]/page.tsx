import { PlannedRoutePage } from "@/components/shared/planned-route-page"

export default async function AdminPlannedPage({ params }: PageProps<"/admin/[...slug]">) {
  const { slug } = await params
  return <PlannedRoutePage segments={["admin", ...slug]} />
}
