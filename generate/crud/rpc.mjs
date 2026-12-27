import { accessOf, edit, importFrom } from '../code.mjs'

const INDEX = 'packages/rpc/src/index.ts'

const queryText = ({ many }) => `import { useQuery } from '@tanstack/react-query'
import { getRpcClient } from '../../client'
import { queryClient } from '../../query'
import { rpcError } from '../../rpcError'

const ${many.SCREAMING}_KEY = ['${many.name}'] as const

export const invalidate${many.Pascal} = () => queryClient.invalidateQueries({ queryKey: ${many.SCREAMING}_KEY })

const fetch${many.Pascal} = async () => {
  const res = await getRpcClient().api${accessOf(many.kebab)}.$get()
  if (res.status !== 200) throw rpcError('fetch${many.Pascal}', res.status)
  return (await res.json()).${many.name}
}

export function use${many.Pascal}() {
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ${many.SCREAMING}_KEY,
    queryFn: fetch${many.Pascal},
  })
  const ${many.name} = data ?? []
  return {
    ${many.name},
    error: error?.message ?? null,
    isLoading,
    isEmpty: !isLoading && !error && ${many.name}.length === 0,
    refetch,
  }
}
`

const addText = ({ one, many }) => `import { useMutation } from '@tanstack/react-query'
import type { InferRequestType } from 'hono/client'
import { getRpcClient, type RpcClient } from '../../client'
import { INLINE_ERROR } from '../../query'
import { validationError } from '../../rpcError'
import { ${one.SCREAMING}_ERROR_MESSAGES } from './${one.name}Errors'
import { invalidate${many.Pascal} } from './use${many.Pascal}'

type Add${one.Pascal}Input = InferRequestType<RpcClient['api']['${many.kebab}']['$post']>['json']

export function useAdd${one.Pascal}() {
  return useMutation({
    mutationFn: async (input: Add${one.Pascal}Input) => {
      const res = await getRpcClient().api${accessOf(many.kebab)}.$post({ json: input })
      if (res.status === 201) return res.json()
      throw await validationError(res, 'add${one.Pascal}', ${one.SCREAMING}_ERROR_MESSAGES)
    },
    meta: INLINE_ERROR,
    onSettled: invalidate${many.Pascal},
  })
}
`

const updateText = ({ one, many }) => `import { useMutation } from '@tanstack/react-query'
import type { InferRequestType } from 'hono/client'
import { getRpcClient, type RpcClient } from '../../client'
import { INLINE_ERROR } from '../../query'
import { rpcMessage, validationError } from '../../rpcError'
import { ${one.SCREAMING}_ERROR_MESSAGES } from './${one.name}Errors'
import { invalidate${many.Pascal} } from './use${many.Pascal}'

type Update${one.Pascal}Input = InferRequestType<
  RpcClient['api']['${many.kebab}'][':id']['$patch']
>['json']

export function useUpdate${one.Pascal}() {
  return useMutation({
    mutationFn: async ({ id, ...json }: Update${one.Pascal}Input & { id: string }) => {
      const res = await getRpcClient().api${accessOf(many.kebab)}[':id'].$patch({ param: { id }, json })
      if (res.status === 200) return res.json()
      if (res.status === 404) throw rpcMessage('${one.name}NotFound')
      throw await validationError(res, 'update${one.Pascal}', ${one.SCREAMING}_ERROR_MESSAGES)
    },
    meta: INLINE_ERROR,
    onSettled: invalidate${many.Pascal},
  })
}
`

const deleteText = ({ one, many }) => `import { useMutation } from '@tanstack/react-query'
import { getRpcClient } from '../../client'
import { INLINE_ERROR } from '../../query'
import { rpcError, rpcMessage } from '../../rpcError'
import { invalidate${many.Pascal} } from './use${many.Pascal}'

export function useDelete${one.Pascal}() {
  return useMutation({
    mutationFn: async (id: string) => {
      const { status } = await getRpcClient().api${accessOf(many.kebab)}[':id'].$delete({ param: { id } })
      if (status === 204) return
      if (status === 404) throw rpcMessage('${one.name}NotFound')
      throw rpcError('delete${one.Pascal}', status)
    },
    meta: INLINE_ERROR,
    onSettled: invalidate${many.Pascal},
  })
}
`

const errorsText = ({ one, many, fields, errors, errorsName }) => {
  const tooLong = fields.filter(({ errors: own }) => own.some(([key]) => key.endsWith('TooLong')))
  const imported = [
    ...(errors.length > 0 ? [errorsName] : []),
    ...tooLong.map((f) => f.consts[0][0]),
  ]
  const lines = fields.flatMap((field) =>
    field.errors.map(([key]) => {
      const max = key.endsWith('TooLong') ? `, { max: ${field.consts[0][0]} }` : ''
      return `  [${errorsName}.${key}]: () => t('${many.name}.${key}'${max}),`
    }),
  )
  const translate = errors.length > 0 ? "import { t } from '@app/i18n'" : ''
  return `${importFrom(imported.sort(), '@app/api/limits')}${translate}

export const ${one.SCREAMING}_ERROR_MESSAGES: Record<string, () => string> = {
${lines.join('\n')}
}
`
}

export const rpcFiles = (m) => {
  const dir = `packages/rpc/src/features/${m.many.name}`
  return [
    { path: `${dir}/use${m.many.Pascal}.ts`, text: queryText(m) },
    { path: `${dir}/add${m.one.Pascal}.ts`, text: addText(m) },
    { path: `${dir}/update${m.one.Pascal}.ts`, text: updateText(m) },
    { path: `${dir}/delete${m.one.Pascal}.ts`, text: deleteText(m) },
    { path: `${dir}/${m.one.name}Errors.ts`, text: errorsText(m) },
  ]
}

export const rpcEdits = ({ one, many, consts }) => {
  const feature = (hook, file) => `export { ${hook} } from './features/${many.name}/${file}'`
  const hooks = [
    feature(`use${many.Pascal}`, `use${many.Pascal}`),
    feature(`useAdd${one.Pascal}`, `add${one.Pascal}`),
    feature(`useUpdate${one.Pascal}`, `update${one.Pascal}`),
    feature(`useDelete${one.Pascal}`, `delete${one.Pascal}`),
  ]
  const limits = consts.map(([name]) => name)
  return [
    edit(
      INDEX,
      "export { … } from './features/…'",
      /^export \{[^}]*\} from '\.\/features\/[^']+'$/gm,
      `\n${hooks.join('\n')}`,
    ),
    ...(limits.length === 0
      ? []
      : [
          edit(
            INDEX,
            "export { … } from '@app/api/limits'",
            /export \{[^}]*?(?=,?\s*\} from '@app\/api\/limits')/g,
            `, ${limits.join(', ')}`,
          ),
        ]),
  ]
}
