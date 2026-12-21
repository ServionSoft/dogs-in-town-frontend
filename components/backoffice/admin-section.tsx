import type { ReactNode } from "react"

import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type AdminSectionProps = {
  title: ReactNode
  description?: ReactNode
  /** Top-right slot, e.g. a status badge or a secondary link. */
  action?: ReactNode
  /** Usually the Save button; rendered in the card's tinted footer. */
  footer?: ReactNode
  className?: string
  contentClassName?: string
  children: ReactNode
}

export function AdminSection({ title, description, action, footer, className, contentClassName, children }: AdminSectionProps) {
  return (
    <Card className={className}>
      <CardHeader className="border-b">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      <CardContent className={cn("flex flex-col gap-4", contentClassName)}>{children}</CardContent>
      {footer ? <CardFooter className="justify-end gap-2">{footer}</CardFooter> : null}
    </Card>
  )
}
