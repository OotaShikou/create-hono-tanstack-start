import { checkedFields, needsInput } from './fields.mjs'

const sentOf = (m) => (needsInput(m) ? `inputOf${m.one.Pascal}(form.draft)` : 'form.draft')

const importsText = (m) => {
  const { one } = m
  const names = [
    `EMPTY_${one.SCREAMING}`,
    `${one.Pascal}Fields`,
    `draftOf${one.Pascal}`,
    ...(needsInput(m) ? [`inputOf${one.Pascal}`] : []),
    ...(checkedFields(m).length > 0 ? [`problemsOf${one.Pascal}`] : []),
    `type ${one.Pascal}`,
  ]
  return `import { useTranslation } from 'react-i18next'
import { useAdd${one.Pascal}, useUpdate${one.Pascal} } from '@app/rpc'
import { fieldIds, useDraft } from '@/lib/draft'
import { notify } from '@/lib/notify'
import { DraftForm } from '@/components/draft-form'
import { ${names.join(', ')} } from '@/components/${one.kebab}-fields'
`
}

const draftText = (m, scope, initial) => {
  const problems = checkedFields(m).length > 0 ? `, problemsOf${m.one.Pascal}` : ''
  return `useDraft(fieldIds('${m.many.kebab}-${scope}'), ${scope === 'add' ? 'add' : 'update'}, ${initial}${problems})`
}

const addFormText = (m) => {
  const { one, many } = m
  return `export function ${one.Pascal}Form() {
  const { t } = useTranslation()
  const add = useAdd${one.Pascal}()
  const form = ${draftText(m, 'add', `EMPTY_${one.SCREAMING}`)}

  const send = () =>
    form.submit((done) =>
      add.mutate(${sentOf(m)}, {
        onSuccess: () => {
          notify.success(t('${many.name}.added'))
          form.reset()
        },
        onSettled: done,
      }),
    )

  return (
    <DraftForm testId="${many.kebab}" form={form} onSend={send}>
      <${one.Pascal}Fields form={form} />
    </DraftForm>
  )
}
`
}

const editFormText = (m) => {
  const { one, many } = m
  return `export function ${one.Pascal}EditForm({
  ${one.name},
  onClose,
}: {
  ${one.name}: ${one.Pascal}
  onClose: () => void
}) {
  const { t } = useTranslation()
  const update = useUpdate${one.Pascal}()
  const form = ${draftText(m, 'edit', `draftOf${one.Pascal}(${one.name})`)}

  const send = () =>
    form.submit((done) =>
      update.mutate(
        { id: ${one.name}.id, ...${sentOf(m)} },
        {
          onSuccess: () => {
            notify.success(t('${many.name}.saved'))
            onClose()
          },
          onSettled: done,
        },
      ),
    )

  return (
    <DraftForm testId="${many.kebab}-edit" form={form} onSend={send} onClose={onClose}>
      <${one.Pascal}Fields form={form} />
    </DraftForm>
  )
}
`
}

export const formText = (m) => [importsText(m), addFormText(m), editFormText(m)].join('\n')
