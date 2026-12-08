import { spawnSync } from 'node:child_process'
import process from 'node:process'

export const die = (message) => {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

export const run = (command, args, { capture = false, env, soft = false } = {}) => {
  const { error, status, stdout } = spawnSync(command, args, {
    stdio: ['ignore', capture ? 'pipe' : 'inherit', soft ? 'ignore' : 'inherit'],
    encoding: 'utf8',
    env: { ...process.env, ...env },
  })
  if (error) throw error
  if (status !== 0) {
    if (soft) return null
    process.exit(status ?? 1)
  }
  return stdout
}
