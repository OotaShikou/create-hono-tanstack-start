import type { ReactNode } from 'react'
import { TriangleAlertIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ErrorText({
  children,
  className,
  id,
  testId,
}: {
  children: ReactNode
  className?: string
  id?: string
  testId?: string
}) {
  return (
    <p
      id={id}
      role="alert"
      className={cn('flex items-start gap-1.5 text-sm text-destructive', className)}
      data-testid={testId}
    >
      <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  )
}
