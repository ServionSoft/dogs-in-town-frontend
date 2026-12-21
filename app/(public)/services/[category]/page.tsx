import { CategoryDetail } from "@/app/(public)/services/[category]/_components/category-detail"
import { PageContainer } from "@/components/layout/page-container"

export default async function CategoryPage({ params }: PageProps<"/services/[category]">) {
  const { category } = await params
  return (
    <PageContainer>
      <CategoryDetail slug={category} />
    </PageContainer>
  )
}
