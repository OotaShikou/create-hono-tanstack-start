import type { ReactNode } from 'react'
import { ErrorText } from '@/components/error-text'

type FieldProps = {
  id: string
  'data-testid': string
  'aria-invalid'?: true
  'aria-describedby'?: string
}

export function FormField({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: ReactNode
  hint?: string
  error?: string | null
  children: (props: FieldProps) => ReactNode
}) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const describedBy = [error ? errorId : '', hint ? hintId : ''].join(' ').trim()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({
        id,
        'data-testid': id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy || undefined,
      })}
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground" data-testid={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <ErrorText id={errorId} testId={errorId}>
          {error}
        </ErrorText>
      )}
    </div>
  )
}
