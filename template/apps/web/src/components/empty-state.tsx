import type { ReactNode } from 'react'

export function EmptyState({
  message,
  children,
  testId,
}: {
  message: string
  children?: ReactNode
  testId: string
}) {
  return (
    <div className="flex flex-col items-start gap-3" data-testid={testId}>
      <p className="text-sm text-muted-foreground">{message}</p>
      {children}
    </div>
  )
}
