import { CircleAlertIcon, RotateCwIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { ApiError } from "@/lib/api/client"

type QueryStateProps<T> = {
  data: T | undefined
  loading: boolean
  error: ApiError | undefined
  onRetry: () => void
  skeleton?: ReactNode
  children: (data: T) => ReactNode
}

export function QueryState<T>({ data, loading, error, onRetry, skeleton, children }: QueryStateProps<T>) {
  if (error) {
    return (
      <Alert variant="destructive">
        <CircleAlertIcon />
        <AlertTitle>Couldn&apos;t load this</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" onClick={onRetry}>
            <RotateCwIcon data-icon="inline-start" />
            Retry
          </Button>
        </AlertAction>
      </Alert>
    )
  }
  if (loading || data === undefined) {
    return skeleton ?? <DefaultSkeleton />
  }
  return children(data)
}

function DefaultSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-1/3" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  )
}
