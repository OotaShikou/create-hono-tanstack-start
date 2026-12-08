import { t, type Translation } from '@app/i18n'

type RpcMessages = Translation['rpc']
type RpcAction = keyof RpcMessages['actions']
type RpcMessageKey = Exclude<keyof RpcMessages, 'actions' | 'failed' | 'server'>

export const rpcMessage = (key: RpcMessageKey) => new Error(t(`rpc.${key}`))

export const rpcError = (action: RpcAction, status: number) =>
  status === 429
    ? rpcMessage('tooMany')
    : new Error(t('rpc.failed', { action: t(`rpc.actions.${action}`), status }))

type FieldMessage = { field: string | null; message: string }

export class FieldErrors extends Error {
  errors: FieldMessage[]
  constructor(errors: FieldMessage[]) {
    super(errors[0]?.message)
    this.errors = errors
  }
}

const codesOf = (body: unknown) => {
  const list = (body as { errors?: unknown } | null)?.errors
  if (!Array.isArray(list)) return []
  return list.flatMap((entry: { field?: unknown; error?: unknown }) =>
    typeof entry.error === 'string'
      ? [{ field: typeof entry.field === 'string' ? entry.field : null, code: entry.error }]
      : [],
  )
}

export const validationError = async (
  res: { status: number; json: () => Promise<unknown> },
  action: RpcAction,
  messages: Record<string, () => string>,
) => {
  const body = res.status === 400 ? await res.json().catch(() => null) : null
  const errors = codesOf(body).flatMap(({ field, code }) => {
    const message = messages[code]
    return message ? [{ field, message: message() }] : []
  })
  return errors.length > 0 ? new FieldErrors(errors) : rpcError(action, res.status)
}
