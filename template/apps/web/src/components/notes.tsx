import { useRef, useState, type KeyboardEvent } from 'react'
import { NotebookPenIcon, Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NOTE_BODY_MAX, useAddNote, useDeleteNote, useNotes } from '@app/rpc'
import { useDisclosure } from '@/lib/disclosure'
import { useDiscardGuard, useFieldFocus, useMarkDirty } from '@/lib/discard'
import { focusField, useFormError } from '@/lib/form-error'
import { pressed } from '@/lib/keys'
import { notify } from '@/lib/notify'
import { useOnce } from '@/lib/once'
import { ConfirmBox } from '@/components/confirm-box'
import { DiscardConfirm } from '@/components/discard-confirm'
import { EmptyState } from '@/components/empty-state'
import { ErrorText } from '@/components/error-text'
import { FormField } from '@/components/form-field'
import { LoadError } from '@/components/load-error'
import { RowsPlaceholder } from '@/components/skeleton'
import { SubmitButton } from '@/components/submit-button'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

const NOTE_INPUT_ID = 'notes-input'

type Note = ReturnType<typeof useNotes>['notes'][number]

export function Notes() {
  const { t } = useTranslation()
  const heading = useRef<HTMLHeadingElement>(null)

  return (
    <section className="flex w-full flex-col gap-4" data-testid="notes">
      <h2 ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">
        {t('notes.title')}
      </h2>
      <NoteForm />
      <NoteList onDeleted={() => heading.current?.focus()} />
    </section>
  )
}

function useNoteDraft() {
  const { t } = useTranslation()
  const add = useAddNote()
  const once = useOnce()
  const errors = useFormError(add, () => NOTE_INPUT_ID)
  const [body, setBody] = useState('')
  const guard = useDiscardGuard()
  useMarkDirty(guard.dirtyRef, body !== '')

  const clear = () => {
    errors.clear()
    setBody('')
    focusField(NOTE_INPUT_ID)
  }

  const send = () => {
    if (body.trim() === '') {
      errors.fail('body', t('notes.bodyEmpty'))
      return
    }
    once((done) =>
      add.mutate(
        { body },
        {
          onSuccess: () => {
            notify.success(t('notes.added'))
            setBody('')
            focusField(NOTE_INPUT_ID)
          },
          onSettled: done,
        },
      ),
    )
  }

  return {
    body,
    errors,
    guard,
    pending: add.isPending,
    send,
    cancel: () => guard.ask(clear),
    edit: (value: string) => {
      errors.clear()
      setBody(value)
    },
  }
}

function NoteActions({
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
      <SubmitButton pending={pending} pendingLabel={t('notes.adding')} data-testid="notes-add">
        {t('notes.add')}
      </SubmitButton>
      {canCancel && (
        <Button type="button" variant="outline" onClick={onCancel} data-testid="notes-cancel">
          {t('notes.cancel')}
        </Button>
      )}
    </div>
  )
}

function NoteForm() {
  const { t } = useTranslation()
  const draft = useNoteDraft()
  const { body, errors, guard } = draft
  const formRef = useRef<HTMLFormElement>(null)
  const { remember, restore } = useFieldFocus(formRef)

  const keyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (pressed(event, 'Escape') && body !== '') draft.cancel()
    if (pressed(event, 'Enter') && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      draft.send()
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
          draft.send()
        }}
        onFocus={remember}
        onKeyDown={keyDown}
        data-testid="notes-form"
      >
        <FormField id={NOTE_INPUT_ID} label={t('notes.label')} error={errors.errorOf('body')}>
          {(props) => (
            <Textarea
              {...props}
              value={body}
              maxLength={NOTE_BODY_MAX}
              onChange={(event) => draft.edit(event.target.value)}
            />
          )}
        </FormField>
        {errors.formError && <ErrorText testId="notes-form-error">{errors.formError}</ErrorText>}
        <NoteActions pending={draft.pending} canCancel={body !== ''} onCancel={draft.cancel} />
      </form>
      {guard.asking && (
        <DiscardConfirm
          testId="notes-discard"
          onDiscard={guard.discard}
          onKeep={guard.keep}
          returnFocus={restore}
        />
      )}
    </>
  )
}

function DeleteConfirm({
  id,
  onClose,
  onDeleted,
}: {
  id: string
  onClose: () => void
  onDeleted: () => void
}) {
  const { t } = useTranslation()
  const remove = useDeleteNote()

  return (
    <ConfirmBox
      testId="notes-delete"
      message={t('notes.deleteConfirm')}
      confirmLabel={t('notes.deleteYes')}
      pendingLabel={t('notes.deleting')}
      cancelLabel={t('notes.deleteNo')}
      pending={remove.isPending}
      error={remove.error?.message}
      onCancel={onClose}
      onConfirm={(done) =>
        remove.mutate(id, {
          onSuccess: () => {
            notify.success(t('notes.deleted'))
            onDeleted()
          },
          onSettled: done,
        })
      }
    />
  )
}

function NoteRow({ note, onDeleted }: { note: Note; onDeleted: () => void }) {
  const { t } = useTranslation()
  const [confirming, trigger] = useDisclosure()

  return (
    <li
      className="flex animate-enter flex-col gap-2 py-1.5 pr-1.5 pl-3 text-sm"
      data-testid="notes-row"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 flex-1">{note.body}</span>
        {!confirming.open && (
          <Button
            ref={trigger}
            variant="ghost"
            size="icon-sm"
            aria-label={t('notes.delete')}
            onClick={confirming.show}
            data-testid="notes-delete"
          >
            <Trash2Icon />
          </Button>
        )}
      </div>
      {confirming.open && (
        <DeleteConfirm id={note.id} onClose={confirming.hide} onDeleted={onDeleted} />
      )}
    </li>
  )
}

function NoteList({ onDeleted }: { onDeleted: () => void }) {
  const { t } = useTranslation()
  const { notes, error, isLoading, isEmpty, refetch } = useNotes()

  return (
    <>
      {error && <LoadError error={error} onRetry={refetch} testId="notes-error" />}
      {isLoading && <RowsPlaceholder label={t('common.loading')} testId="notes-loading" />}
      {isEmpty && (
        <EmptyState icon={NotebookPenIcon} message={t('notes.empty')} testId="notes-empty">
          <Button
            variant="outline"
            onClick={() => focusField(NOTE_INPUT_ID)}
            data-testid="notes-empty-write"
          >
            {t('notes.emptyAction')}
          </Button>
        </EmptyState>
      )}
      {notes.length > 0 && (
        <ul className="divide-y rounded-lg border" data-testid="notes-list">
          {notes.map((note) => (
            <NoteRow key={note.id} note={note} onDeleted={onDeleted} />
          ))}
        </ul>
      )}
    </>
  )
}
