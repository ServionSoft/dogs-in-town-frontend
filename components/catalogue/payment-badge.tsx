import { Badge } from "@/components/ui/badge"
import { flowLabel, paymentLabel } from "@/lib/catalogue-display"
import type { ServiceCategory } from "@/lib/types"

type CategoryBadgeInfo = Pick<ServiceCategory, "paymentMode" | "depositCents" | "depositBasis" | "flow">

export function PaymentBadges({ category }: { category: CategoryBadgeInfo }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge variant={category.paymentMode === "deposit" ? "info" : "secondary"}>{paymentLabel(category)}</Badge>
      {category.flow === "request" ? <Badge variant="warning">{flowLabel(category)}</Badge> : null}
    </div>
  )
}
