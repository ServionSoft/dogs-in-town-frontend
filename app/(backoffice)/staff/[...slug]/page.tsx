import { PlannedRoutePage } from "@/components/shared/planned-route-page"

export default async function StaffPlannedPage({ params }: PageProps<"/staff/[...slug]">) {
  const { slug } = await params
  return <PlannedRoutePage segments={["staff", ...slug]} />
}
