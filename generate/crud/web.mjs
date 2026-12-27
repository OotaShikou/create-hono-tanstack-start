import { KINDS, fieldsFileText } from './fields.mjs'
import { formText } from './form.mjs'

const valueText = (m, field) => {
  const { one, many } = m
  const id = field.optional ? ` data-testid="${many.kebab}-row-${field.kebab}"` : ''
  const block = `      <div${id}>
        <dt className="text-xs text-muted-foreground">{t('${many.name}.${field.name}Label')}</dt>
        ${KINDS[field.type].show(field, m)}
      </div>`
  return field.optional ? `{${one.name}.${field.name} !== null && (\n${block}\n)}` : block
}

const valuesText = (
  m,
) => `function ${m.one.Pascal}Values({ ${m.one.name} }: { ${m.one.name}: ${m.one.Pascal} }) {
  const { t } = useTranslation()
  return (
    <dl className="flex min-w-0 flex-1 flex-col gap-1">
${m.fields.map((field) => valueText(m, field)).join('\n')}
    </dl>
  )
}
`

const deleteText = ({ one, many }) => `function Delete${one.Pascal}({
  id,
  onClose,
  onDeleted,
}: {
  id: string
  onClose: () => void
  onDeleted: () => void
}) {
  const { t } = useTranslation()
  const remove = useDelete${one.Pascal}()

  return (
    <DeleteConfirm
      pending={remove.isPending}
      error={remove.error?.message}
      onCancel={onClose}
      testId="${many.kebab}-delete"
      message={t('${many.name}.deleteConfirm')}
      onConfirm={(done) =>
        remove.mutate(id, {
          onSuccess: () => {
            notify.success(t('${many.name}.deleted'))
            onDeleted()
          },
          onSettled: done,
        })
      }
    />
  )
}
`

const rowText = ({ one, many }) => `function ${one.Pascal}Row({
  ${one.name},
  onDeleted,
}: {
  ${one.name}: ${one.Pascal}
  onDeleted: () => void
}) {
  const { t } = useTranslation()
  const [confirming, deleteTrigger] = useDisclosure()
  const [editing, editTrigger] = useDisclosure()

  return (
    <li
      className="flex animate-enter flex-col gap-2 py-1.5 pr-1.5 pl-3 text-sm"
      data-testid="${many.kebab}-row"
    >
      <div className="flex items-start justify-between gap-3">
        <${one.Pascal}Values ${one.name}={${one.name}} />
        {!confirming.open && !editing.open && (
          <div className="flex shrink-0">
            <Button
              ref={editTrigger}
              variant="ghost"
              size="icon-sm"
              aria-label={t('${many.name}.edit')}
              onClick={editing.show}
              data-testid="${many.kebab}-edit"
            >
              <PencilIcon />
            </Button>
            <Button
              ref={deleteTrigger}
              variant="ghost"
              size="icon-sm"
              aria-label={t('${many.name}.delete')}
              onClick={confirming.show}
              data-testid="${many.kebab}-delete"
            >
              <Trash2Icon />
            </Button>
          </div>
        )}
      </div>
      {confirming.open && (
        <Delete${one.Pascal} id={${one.name}.id} onClose={confirming.hide} onDeleted={onDeleted} />
      )}
      {editing.open && <${one.Pascal}EditForm ${one.name}={${one.name}} onClose={editing.hide} />}
    </li>
  )
}
`

const listText = ({
  one,
  many,
}) => `function ${one.Pascal}List({ onDeleted }: { onDeleted: () => void }) {
  const { t } = useTranslation()
  const { ${many.name}, error, isLoading, isEmpty, refetch } = use${many.Pascal}()

  return (
    <>
      {error && <LoadError error={error} onRetry={refetch} testId="${many.kebab}-error" />}
      {isLoading && <RowsPlaceholder label={t('common.loading')} testId="${many.kebab}-loading" />}
      {isEmpty && <EmptyState message={t('${many.name}.empty')} testId="${many.kebab}-empty" />}
      {${many.name}.length > 0 && (
        <ul className="divide-y rounded-lg border" data-testid="${many.kebab}-list">
          {${many.name}.map((${one.name}) => (
            <${one.Pascal}Row key={${one.name}.id} ${one.name}={${one.name}} onDeleted={onDeleted} />
          ))}
        </ul>
      )}
    </>
  )
}
`

const screenText = ({ one, many }) => `export function ${many.Pascal}() {
  const { t } = useTranslation()
  const heading = useRef<HTMLHeadingElement>(null)

  return (
    <section className="flex w-full flex-col gap-4" data-testid="${many.kebab}">
      <h1 ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">
        {t('${many.name}.title')}
      </h1>
      <${one.Pascal}Form />
      <${one.Pascal}List onDeleted={() => heading.current?.focus()} />
    </section>
  )
}
`

const importsText = ({ one, many, fields }) => `import { useRef } from 'react'
import { PencilIcon, Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useDelete${one.Pascal}, use${many.Pascal} } from '@app/rpc'
import { useDisclosure } from '@/lib/disclosure'
import { notify } from '@/lib/notify'
import { DeleteConfirm } from '@/components/delete-confirm'
import { EmptyState } from '@/components/empty-state'
import { LoadError } from '@/components/load-error'
import { ${one.Pascal}EditForm, ${one.Pascal}Form } from '@/components/${one.kebab}-form'
import type { ${one.Pascal} } from '@/components/${one.kebab}-fields'
import { RowsPlaceholder } from '@/components/skeleton'
import { Button } from '@/components/ui/button'
${fields.some(({ type }) => type === 'boolean') ? "import { Checkbox } from '@/components/ui/checkbox'\n" : ''}`

const pageText = ({ many }) => `import { createFileRoute } from '@tanstack/react-router'
import { titleMeta } from '@/lib/app-title'
import { ${many.Pascal} } from '@/components/${many.kebab}'

export const Route = createFileRoute('/_app/${many.kebab}')({
  ssr: false,
  head: ({ match }) => titleMeta(match.context.i18n.t('${many.name}.title')),
  component: ${many.Pascal}Page,
})

function ${many.Pascal}Page() {
  return (
    <div className="w-full" data-testid="${many.kebab}-page">
      <${many.Pascal} />
    </div>
  )
}
`

export const webFiles = (m) => [
  { path: `apps/web/src/components/${m.one.kebab}-fields.tsx`, text: fieldsFileText(m) },
  { path: `apps/web/src/components/${m.one.kebab}-form.tsx`, text: formText(m) },
  {
    path: `apps/web/src/components/${m.many.kebab}.tsx`,
    text: [
      importsText(m),
      valuesText(m),
      deleteText(m),
      rowText(m),
      listText(m),
      screenText(m),
    ].join('\n'),
  },
  { path: `apps/web/src/routes/_app/${m.many.kebab}.tsx`, text: pageText(m) },
]
