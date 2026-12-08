import { URL } from 'node:url'

const WORKERS_DEV_HOST = /^[^.]+\.([^.]+\.workers\.dev)$/

export const workersDevSibling = (ownUrl, workerName) => {
  if (!URL.canParse(ownUrl)) return null
  const account = WORKERS_DEV_HOST.exec(new URL(ownUrl).hostname)?.[1]
  return account ? `https://${workerName}.${account}` : null
}
