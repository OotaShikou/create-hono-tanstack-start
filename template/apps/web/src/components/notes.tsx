import { useRef } from 'react'
import { Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NOTE_BODY_MAX, useAddNote, useDeleteNote, useNotes } from '@app/rpc'
import { useDisclosure } from '@/lib/disclosure'
import { useDraft, type Translate } from '@/lib/draft'
import { notify } from '@/lib/notify'
import { DeleteConfirm } from '@/components/delete-confirm'
import { DraftForm } from '@/components/draft-form'
import { EmptyState } from '@/components/empty-state'
import { FormField } from '@/components/form-field'
import { LoadError } from '@/components/load-error'
import { RowsPlaceholder } from '@/components/skeleton'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

const NOTE_INPUT_ID = 'notes-input'

type Note = ReturnType<typeof useNotes>['notes'][number]

const noteProblems = ({ body }: { body: string }, t: Translate) =>
  body.trim() === '' ? [{ field: 'body', message: t('notes.bodyEmpty') }] : []

export function Notes() {
  const { t } = useTranslation()
  const heading = useRef<HTMLHeadingElement>(null)

  return (
    <section className="flex w-full flex-col gap-4" data-testid="notes">
      <h1 ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">
        {t('notes.title')}
      </h1>
      <NoteForm />
      <NoteList onDeleted={() => heading.current?.focus()} />
    </section>
  )
}

function NoteForm() {
  const { t } = useTranslation()
  const add = useAddNote()
  const form = useDraft(() => NOTE_INPUT_ID, add, { body: '' }, noteProblems)

  const send = () =>
    form.submit((done) =>
      add.mutate(form.draft, {
        onSuccess: () => {
          notify.success(t('notes.added'))
          form.reset()
        },
        onSettled: done,
      }),
    )

  return (
    <DraftForm testId="notes" form={form} onSend={send}>
      <FormField {...form.field('body')} label={t('notes.label')}>
        {(props) => <Textarea {...props} {...form.text('body')} maxLength={NOTE_BODY_MAX} />}
      </FormField>
    </DraftForm>
  )
}

function DeleteNote({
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
    <DeleteConfirm
      pending={remove.isPending}
      error={remove.error?.message}
      onCancel={onClose}
      testId="notes-delete"
      message={t('notes.deleteConfirm')}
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
        <DeleteNote id={note.id} onClose={confirming.hide} onDeleted={onDeleted} />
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
      {isEmpty && <EmptyState message={t('notes.empty')} testId="notes-empty" />}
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
