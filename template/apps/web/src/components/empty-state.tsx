import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export function EmptyState({
  icon: Icon,
  message,
  children,
  testId,
}: {
  icon: LucideIcon
  message: string
  children?: ReactNode
  testId: string
}) {
  return (
    <div
      className="flex animate-enter flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center"
      data-testid={testId}
    >
      <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="max-w-sm text-sm text-balance text-muted-foreground">{message}</p>
      {children}
    </div>
  )
}
