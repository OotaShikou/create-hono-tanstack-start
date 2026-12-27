import { useEffect, useEffectEvent, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useDiscardGuard, useFieldFocus, useMarkDirty } from '@/lib/discard'
import { pressed } from '@/lib/keys'
import { DiscardConfirm } from '@/components/discard-confirm'
import { ErrorText } from '@/components/error-text'
import { SubmitButton } from '@/components/submit-button'
import { Button } from '@/components/ui/button'

type DraftFormProps = {
  testId: string
  form: {
    edited: boolean
    pending: boolean
    errors: { formError: string | null }
    reset: () => void
  }
  onSend: () => void
  onClose?: () => void
  children: ReactNode
}

function FormActions({
  testId,
  adding,
  pending,
  onCancel,
}: {
  testId: string
  adding: boolean
  pending: boolean
  onCancel?: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="flex gap-2">
      <SubmitButton
        pending={pending}
        pendingLabel={adding ? t('common.adding') : t('common.saving')}
        data-testid={`${testId}-${adding ? 'add' : 'save'}`}
      >
        {adding ? t('common.add') : t('common.save')}
      </SubmitButton>
      {onCancel && (
        <Button type="button" variant="outline" onClick={onCancel} data-testid={`${testId}-cancel`}>
          {t('common.cancel')}
        </Button>
      )}
    </div>
  )
}

export function DraftForm({ testId, form, onSend, onClose, children }: DraftFormProps) {
  const guard = useDiscardGuard()
  const formRef = useRef<HTMLFormElement>(null)
  const { remember, restore } = useFieldFocus(formRef)
  const adding = onClose === undefined
  useMarkDirty(guard.dirtyRef, adding && form.edited)
  const canCancel = !adding || form.edited
  const cancel = onClose ?? (() => guard.ask(form.reset))
  const focusForm = useEffectEvent(restore)

  useEffect(() => {
    if (!adding) focusForm()
  }, [adding])

  const keyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (pressed(event, 'Escape') && canCancel) cancel()
    if (pressed(event, 'Enter') && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      onSend()
    }
  }

  return (
    <>
      <form
        ref={formRef}
        className="flex flex-col gap-3"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          onSend()
        }}
        onFocus={remember}
        onKeyDown={keyDown}
        data-testid={`${testId}-form`}
      >
        {children}
        {form.errors.formError && (
          <ErrorText testId={`${testId}-form-error`}>{form.errors.formError}</ErrorText>
        )}
        <FormActions
          testId={testId}
          adding={adding}
          pending={form.pending}
          onCancel={canCancel ? cancel : undefined}
        />
      </form>
      {guard.asking && (
        <DiscardConfirm
          testId={`${testId}-discard`}
          onDiscard={guard.discard}
          onKeep={guard.keep}
          returnFocus={restore}
        />
      )}
    </>
  )
}
