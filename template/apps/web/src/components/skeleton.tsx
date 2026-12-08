import { cn } from '@/lib/utils'

function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('rounded-md bg-muted motion-safe:animate-pulse', className)} />
  )
}

export function RowsPlaceholder({
  label,
  testId,
  count = 3,
}: {
  label: string
  testId: string
  count?: number
}) {
  return (
    <div role="status" aria-busy="true" data-testid={testId}>
      <span className="sr-only">{label}</span>
      <ul aria-hidden className="divide-y overflow-hidden rounded-lg border">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="flex items-center justify-between gap-3 py-1.5 pr-1.5 pl-3">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="size-7 shrink-0 max-sm:size-10" />
          </li>
        ))}
      </ul>
    </div>
  )
}
