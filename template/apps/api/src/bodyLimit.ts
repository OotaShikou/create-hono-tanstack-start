import { bodyLimit } from 'hono/body-limit'

const BODY_BYTES_MAX = 1024 * 1024

export const limitRequestBody = bodyLimit({
  maxSize: BODY_BYTES_MAX,
  onError: (c) => c.json({ error: 'body too large' }, 413),
})
