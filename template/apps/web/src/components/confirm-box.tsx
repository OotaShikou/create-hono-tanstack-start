import { useId } from 'react'
import { ErrorText } from '@/components/error-text'
import { SubmitButton } from '@/components/submit-button'
import { Button } from '@/components/ui/button'
import { pressed } from '@/lib/keys'
import { useOnce } from '@/lib/once'

type ConfirmBoxProps = {
  testId: string
  message: string
  confirmLabel: string
  pendingLabel: string
  cancelLabel: string
  pending: boolean
  error?: string
  onConfirm: (done: () => void) => void
  onCancel: () => void
}

export function ConfirmBox({
  testId,
  message,
  confirmLabel,
  pendingLabel,
  cancelLabel,
  pending,
  error,
  onConfirm,
  onCancel,
}: ConfirmBoxProps) {
  const messageId = useId()
  const once = useOnce()
  return (
    <div
      role="alertdialog"
      aria-labelledby={messageId}
      className="flex animate-enter flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3"
      onKeyDown={(event) => {
        if (pressed(event, 'Escape')) onCancel()
      }}
      data-testid={`${testId}-confirm`}
    >
      <p id={messageId} className="text-sm">
        {message}
      </p>
      {error && <ErrorText testId={`${testId}-error`}>{error}</ErrorText>}
      <div className="flex flex-wrap gap-2">
        <SubmitButton
          type="button"
          variant="destructive"
          size="sm"
          pending={pending}
          pendingLabel={pendingLabel}
          onClick={() => once(onConfirm)}
          data-testid={`${testId}-yes`}
        >
          {confirmLabel}
        </SubmitButton>
        <Button
          variant="outline"
          size="sm"
          autoFocus
          onClick={onCancel}
          data-testid={`${testId}-no`}
        >
          {cancelLabel}
        </Button>
      </div>
    </div>
  )
}
