import { randomBytes } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import * as limits from '../apps/api/src/limits.ts'

const [file, ...fixed] = process.argv.slice(2)
const path = join(import.meta.dirname, '..', file)

const expanded = (line) =>
  line.replace(/\{(\w+)\}/g, (_, name) => {
    if (!(name in limits)) throw new Error(`${name} は apps/api/src/limits.ts にありません`)
    return String(limits[name])
  })

if (!existsSync(path)) {
  const lines = [
    `BETTER_AUTH_SECRET=${randomBytes(32).toString('base64url')}`,
    ...fixed.map(expanded),
  ]
  writeFileSync(path, `${lines.join('\n')}\n`, { mode: 0o600 })
  process.stdout.write(
    `${file} が無かったので、手元用の秘密の値で作りました（git には入りません）\n`,
  )
}
