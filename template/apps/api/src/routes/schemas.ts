import type { Context } from 'hono'
import type { $ZodError } from 'zod/v4/core'

const BAD_INPUT = 'invalid input'

type Validation = { success: true } | { success: false; error: $ZodError }

const firstPerField = (issues: $ZodError['issues']) => {
  const found = new Map<string | null, string>()
  for (const { message, path } of issues) {
    const field = typeof path[0] === 'string' ? path[0] : null
    if (!found.has(field)) found.set(field, message)
  }
  return [...found].map(([field, error]) => ({ field, error }))
}

export const badInput = (result: Validation, c: Context) => {
  if (result.success) return
  const errors = firstPerField(result.error.issues)
  return c.json({ errors: errors.length > 0 ? errors : [{ field: null, error: BAD_INPUT }] }, 400)
}
