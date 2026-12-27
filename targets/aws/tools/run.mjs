import { spawnSync } from 'node:child_process'
import process from 'node:process'

export const die = (message) => {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

export const spawn = (
  command,
  args,
  { quiet = false, capture = false, env = process.env } = {},
) => {
  const idle = quiet ? 'ignore' : 'inherit'
  const result = spawnSync(command, args, {
    stdio: [idle, capture ? 'pipe' : idle, idle],
    encoding: 'utf8',
    env,
  })
  if (result.error) throw result.error
  return result
}

export const run = (command, args, { hint, env } = {}) => {
  const { status } = spawn(command, args, { env })
  if (status === 0) return
  if (hint) process.stderr.write(`${hint}\n`)
  process.exit(status ?? 1)
}
