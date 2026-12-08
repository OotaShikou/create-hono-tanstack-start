import type { ComponentProps } from 'react'
import { Loader2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useHydrated } from '@/lib/hydrated'
import { cn } from '@/lib/utils'

export function SubmitButton({
  pending,
  pendingLabel,
  children,
  className,
  onClick,
  disabled,
  ...props
}: ComponentProps<typeof Button> & { pending: boolean; pendingLabel: string }) {
  const hydrated = useHydrated()
  return (
    <Button
      type="submit"
      disabled={disabled || !hydrated}
      aria-disabled={pending || undefined}
      className={cn('aria-disabled:cursor-progress', className)}
      onClick={(event) => {
        if (pending) event.preventDefault()
        else onClick?.(event)
      }}
      {...props}
    >
      {pending ? (
        <>
          <Loader2Icon className="animate-spin" aria-hidden />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  )
}
