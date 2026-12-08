import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'

const [file] = process.argv.slice(2)
const path = join(import.meta.dirname, '..', file)

if (!existsSync(path)) {
  writeFileSync(path, 'PLATFORM_SECRET=\n', { mode: 0o600 })
  process.stdout.write(
    `${file} が無かったので、空の PLATFORM_SECRET で作りました（プラットフォームの側と同じ値を書きます。git には入りません）\n`,
  )
}
