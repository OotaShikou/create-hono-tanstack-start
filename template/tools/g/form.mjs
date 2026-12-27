const importsText = ({
  one,
  many,
}) => `import { useEffect, useRef, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAdd${one.Pascal}, useUpdate${one.Pascal} } from '@app/rpc'
import { useDiscardGuard, useFieldFocus, useMarkDirty } from '@/lib/discard'
import { pressed } from '@/lib/keys'
import { notify } from '@/lib/notify'
import { DiscardConfirm } from '@/components/discard-confirm'
import { ErrorText } from '@/components/error-text'
import {
  EMPTY,
  ${one.Pascal}Fields,
  draftOf,
  focusFirst,
  inputOf,
  useDraft,
  type ${one.Pascal},
} from '@/components/${one.kebab}-fields'
import { SubmitButton } from '@/components/submit-button'
import { Button } from '@/components/ui/button'

const ADD = '${many.kebab}-add'

const EDIT = '${many.kebab}-edit'
`

const addDraftText = ({ one, many }) => `function useAdd${one.Pascal}Form() {
  const { t } = useTranslation()
  const add = useAdd${one.Pascal}()
  const form = useDraft(ADD, add, EMPTY)
  const guard = useDiscardGuard()
  const edited = JSON.stringify(form.draft) !== JSON.stringify(EMPTY)
  useMarkDirty(guard.dirtyRef, edited)

  const clear = () => {
    form.change(EMPTY)
    focusFirst(ADD)
  }

  const send = () =>
    form.submit((done) =>
      add.mutate(inputOf(form.draft), {
        onSuccess: () => {
          notify.success(t('${many.name}.added'))
          clear()
        },
        onSettled: done,
      }),
    )

  return { ...form, guard, edited, pending: add.isPending, send, cancel: () => guard.ask(clear) }
}
`

const addActionsText = ({ one, many }) => `function Add${one.Pascal}Actions({
  pending,
  canCancel,
  onCancel,
}: {
  pending: boolean
  canCancel: boolean
  onCancel: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="flex gap-2">
      <SubmitButton pending={pending} pendingLabel={t('${many.name}.adding')} data-testid="${many.kebab}-add">
        {t('${many.name}.add')}
      </SubmitButton>
      {canCancel && (
        <Button type="button" variant="outline" onClick={onCancel} data-testid="${many.kebab}-cancel">
          {t('${many.name}.cancel')}
        </Button>
      )}
    </div>
  )
}
`

const addFormText = ({ one, many }) => `export function ${one.Pascal}Form() {
  const form = useAdd${one.Pascal}Form()
  const formRef = useRef<HTMLFormElement>(null)
  const { remember, restore } = useFieldFocus(formRef)

  const keyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (pressed(event, 'Escape') && form.edited) form.cancel()
    if (pressed(event, 'Enter') && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      form.send()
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
          form.send()
        }}
        onFocus={remember}
        onKeyDown={keyDown}
        data-testid="${many.kebab}-form"
      >
        <${one.Pascal}Fields prefix={ADD} draft={form.draft} errors={form.errors} onChange={form.change} />
        {form.errors.formError && (
          <ErrorText testId="${many.kebab}-form-error">{form.errors.formError}</ErrorText>
        )}
        <Add${one.Pascal}Actions pending={form.pending} canCancel={form.edited} onCancel={form.cancel} />
      </form>
      {form.guard.asking && (
        <DiscardConfirm
          testId="${many.kebab}-discard"
          onDiscard={form.guard.discard}
          onKeep={form.guard.keep}
          returnFocus={restore}
        />
      )}
    </>
  )
}
`

const editDraftText = ({
  one,
  many,
}) => `function useEdit${one.Pascal}Form(${one.name}: ${one.Pascal}, onClose: () => void) {
  const { t } = useTranslation()
  const update = useUpdate${one.Pascal}()
  const form = useDraft(EDIT, update, draftOf(${one.name}))

  useEffect(() => focusFirst(EDIT), [])

  const send = () =>
    form.submit((done) =>
      update.mutate(
        { id: ${one.name}.id, ...inputOf(form.draft) },
        {
          onSuccess: () => {
            notify.success(t('${many.name}.saved'))
            onClose()
          },
          onSettled: done,
        },
      ),
    )

  return { ...form, pending: update.isPending, send }
}
`

const editActionsText = ({ one, many }) => `function Edit${one.Pascal}Actions({
  pending,
  onCancel,
}: {
  pending: boolean
  onCancel: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="flex gap-2">
      <SubmitButton pending={pending} pendingLabel={t('${many.name}.saving')} data-testid="${many.kebab}-save">
        {t('${many.name}.save')}
      </SubmitButton>
      <Button type="button" variant="outline" onClick={onCancel} data-testid="${many.kebab}-edit-cancel">
        {t('${many.name}.cancel')}
      </Button>
    </div>
  )
}
`

const editFormText = ({ one, many }) => `export function ${one.Pascal}EditForm({
  ${one.name},
  onClose,
}: {
  ${one.name}: ${one.Pascal}
  onClose: () => void
}) {
  const form = useEdit${one.Pascal}Form(${one.name}, onClose)

  return (
    <form
      className="flex flex-col gap-3"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        form.send()
      }}
      onKeyDown={(event) => {
        if (pressed(event, 'Escape')) onClose()
      }}
      data-testid="${many.kebab}-edit-form"
    >
      <${one.Pascal}Fields prefix={EDIT} draft={form.draft} errors={form.errors} onChange={form.change} />
      {form.errors.formError && (
        <ErrorText testId="${many.kebab}-edit-form-error">{form.errors.formError}</ErrorText>
      )}
      <Edit${one.Pascal}Actions pending={form.pending} onCancel={onClose} />
    </form>
  )
}
`

export const formText = (m) =>
  [
    importsText(m),
    addDraftText(m),
    addActionsText(m),
    addFormText(m),
    editDraftText(m),
    editActionsText(m),
    editFormText(m),
  ].join('\n')
